package main

import (
	"bytes"
	"context"
	"crypto/des"
	"crypto/md5"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"log"
	"math/rand"
	"net/http"
	"strconv"
	"sync"
	"sync/atomic"
	"time"
)

// 目标真实后端地址（转发/压测都会打到这里）
const targetAPI = "http://localhost:8082/api/foreignApi/allOperate"

var httpClient = &http.Client{
	Timeout: 10 * time.Second,
}

const (
	secretKey = "qx00xh5jouzn22t8sbs8ysrbzu289n4f"
	agentCode = "htjx1000"
)

func init() {
	rand.Seed(time.Now().UnixNano())
}

func main() {
	server := &http.Server{
		Addr:              ":9088",
		ReadHeaderTimeout: 5 * time.Second,
	}

	http.HandleFunc("/api/foreignApi/allOperate", proxyToTarget)
	http.HandleFunc("/api/loadTest", runLoadTest)

	log.Println("Go server listening on :9088")
	if err := server.ListenAndServe(); err != nil {
		log.Fatal(err)
	}
}

// --------------- CORS ---------------
func addCORS(w http.ResponseWriter) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
	w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Credentials", "true")
}

// --------------- 代理到真实接口 ---------------
func proxyToTarget(w http.ResponseWriter, r *http.Request) {
	addCORS(w)
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}

	start := time.Now()
	defer func() {
		log.Printf("%s %s %v", r.Method, r.URL.Path, time.Since(start))
	}()

	bodyBytes, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "read body error", http.StatusBadRequest)
		return
	}

	finalPayload, err := buildPayload(bodyBytes)
	if err != nil {
		http.Error(w, "build payload error: "+err.Error(), http.StatusBadRequest)
		return
	}

	req, err := http.NewRequest(http.MethodPost, targetAPI, bytes.NewReader(finalPayload))
	if err != nil {
		http.Error(w, "build request error", http.StatusInternalServerError)
		return
	}
	req.Header.Set("Content-Type", r.Header.Get("Content-Type"))
	if auth := r.Header.Get("Authorization"); auth != "" {
		req.Header.Set("Authorization", auth)
	}

	resp, err := httpClient.Do(req)
	if err != nil {
		http.Error(w, "call target error: "+err.Error(), http.StatusBadGateway)
		return
	}
	defer resp.Body.Close()

	for k, vals := range resp.Header {
		for _, v := range vals {
			w.Header().Add(k, v)
		}
	}
	addCORS(w)
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

// --------------- 压测接口（后端并发发起请求） ---------------
type loadTestReq struct {
	Concurrency int             `json:"concurrency"`
	DurationSec int             `json:"durationSec"`
	Payload     json.RawMessage `json:"payload"`
}

type loadTestResp struct {
	Sent     int64 `json:"sent"`
	Success  int64 `json:"success"`
	Errors   int64 `json:"errors"`
	Duration int   `json:"durationSec"`
}

func runLoadTest(w http.ResponseWriter, r *http.Request) {
	addCORS(w)
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	bodyBytes, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "read body error", http.StatusBadRequest)
		return
	}

	var req loadTestReq
	if err := json.Unmarshal(bodyBytes, &req); err != nil {
		http.Error(w, "invalid json", http.StatusBadRequest)
		return
	}

	// 如果调用方直接传入模板（无 payload 包裹），则把整个 body 当作模板
	if len(req.Payload) == 0 || string(req.Payload) == "null" {
		var raw map[string]interface{}
		if err := json.Unmarshal(bodyBytes, &raw); err == nil {
			if _, ok := raw["payload"]; !ok {
				req.Payload = bodyBytes
			}
		}
	}

	if req.Concurrency <= 0 {
		req.Concurrency = 10
	}
	if req.DurationSec <= 0 {
		req.DurationSec = 10
	}

	templateBytes, err := json.Marshal(req.Payload)
	if err != nil {
		http.Error(w, "invalid payload", http.StatusBadRequest)
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), time.Duration(req.DurationSec)*time.Second)
	defer cancel()

	var sent, success, errors int64
	wg := sync.WaitGroup{}
	wg.Add(req.Concurrency)

	for i := 0; i < req.Concurrency; i++ {
		go func() {
			defer wg.Done()
			for {
				select {
				case <-ctx.Done():
					return
				default:
					atomic.AddInt64(&sent, 1)
					finalPayload, err := buildPayload(templateBytes)
					if err != nil {
						atomic.AddInt64(&errors, 1)
						continue
					}
					resp, err := httpClient.Post(targetAPI, "application/json", bytes.NewReader(finalPayload))
					if err != nil {
						atomic.AddInt64(&errors, 1)
						continue
					}
					io.Copy(io.Discard, resp.Body)
					resp.Body.Close()
					if resp.StatusCode >= 200 && resp.StatusCode < 300 {
						atomic.AddInt64(&success, 1)
					} else {
						atomic.AddInt64(&errors, 1)
					}
				}
			}
		}()
	}

	wg.Wait()

	result := loadTestResp{
		Sent:     sent,
		Success:  success,
		Errors:   errors,
		Duration: req.DurationSec,
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}

// --------------- 辅助 ---------------
func randomSuffix(n int) string {
	const letters = "0123456789abcdefghijklmnopqrstuvwxyz"
	b := make([]byte, n)
	for i := range b {
		b[i] = letters[rand.Intn(len(letters))]
	}
	return string(b)
}

// buildPayload applies timestamp/sign/agentOrderCode and DES-encodes bodyInfo
func buildPayload(template []byte) ([]byte, error) {
	var payload map[string]interface{}
	if err := json.Unmarshal(template, &payload); err != nil {
		return nil, err
	}
	if payload == nil {
		payload = map[string]interface{}{}
	}

	ts := time.Now().Format("20060102150405")
	sign := md5String(ts + agentCode + secretKey)
	orderCode := "T" + strconv.FormatInt(time.Now().UnixNano(), 10) + randomSuffix(6)

	// authentication
	auth := map[string]interface{}{
		"timeStamp":   ts,
		"agentCode":   agentCode,
		"serviceName": "bookOrder",
		"sign":        sign,
	}
	if v, ok := payload["authentication"].(map[string]interface{}); ok && v != nil {
		if svc, ok2 := v["serviceName"].(string); ok2 && svc != "" {
			auth["serviceName"] = svc
		}
	}
	payload["authentication"] = auth

	// bodyInfo map
	bodyInfo, ok := payload["bodyInfo"].(map[string]interface{})
	if !ok || bodyInfo == nil {
		bodyInfo = map[string]interface{}{}
	}
	bodyInfo["agentOrderCode"] = orderCode

	bodyBytes, err := json.Marshal(bodyInfo)
	if err != nil {
		return nil, err
	}
	cipherHex, err := desEncryptHex(bodyBytes, secretKey)
	if err != nil {
		return nil, err
	}
	// replace bodyInfo with encrypted hex string
	payload["bodyInfo"] = cipherHex

	return json.Marshal(payload)
}

func md5String(s string) string {
	sum := md5.Sum([]byte(s))
	return hex.EncodeToString(sum[:])
}

func desEncryptHex(src []byte, key string) (string, error) {
	keyBytes := []byte(key)
	if len(keyBytes) < 8 {
		return "", errors.New("key length < 8")
	}
	keyBytes = keyBytes[:8] // CryptoJS DES.parse uses first 8 bytes

	block, err := des.NewCipher(keyBytes)
	if err != nil {
		return "", err
	}
	bs := block.BlockSize()
	src = pkcs7Pad(src, bs)
	dst := make([]byte, len(src))
	for i := 0; i < len(src); i += bs {
		block.Encrypt(dst[i:i+bs], src[i:i+bs])
	}
	return hex.EncodeToString(dst), nil
}

func pkcs7Pad(data []byte, blockSize int) []byte {
	pad := blockSize - (len(data) % blockSize)
	if pad == 0 {
		pad = blockSize
	}
	return append(data, bytes.Repeat([]byte{byte(pad)}, pad)...)
}
