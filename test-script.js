// 测试前置脚本和变量替换功能
import { executePreScript, replaceTemplateVariables } from './utils/scriptExecutor.js';

// 测试脚本
const testScript = `
// 获取当前时间并按 yyyymmddhhmmss 的格式格式化
const now = new Date();
const year = ('0000' + now.getFullYear()).slice(-4);
const month = ('0' + (now.getMonth() + 1)).slice(-2);
const day = ('0' + now.getDate()).slice(-2);
const hour = ('0' + now.getHours()).slice(-2);
const minute = ('0' + now.getMinutes()).slice(-2);
const second = ('0' + now.getSeconds()).slice(-2);
const timestamp = year + month + day + hour + minute + second;

// 设置环境变量存储时间戳
pm.environment.set("timestamp", timestamp);

//从环境变量中获取
let agentCode = 'htjx1000';

// 定义密钥
const secretKey = 'qx00xh5jouzn22t8sbs8ysrbzu289n4f';

// 拼接字符串用于签名
const stringToSign = timestamp + agentCode + secretKey;

// 函数用于生成MD5散列
function md5(str) {
  return CryptoJS.MD5(str).toString(CryptoJS.enc.Hex).toLowerCase();
}

// 生成拼接字符串的MD5散列
const sign = md5(stringToSign);

// 设置环境变量存储签名
pm.environment.set("sign", sign);
`;

async function test() {
  console.log('Testing pre-script execution...');

  const request = {
    body: '{"test": "value"}'
  };

  const result = await executePreScript(testScript, request);

  if (result.error) {
    console.error('Script error:', result.error);
  } else {
    console.log('Environment variables:', result.environment);

    // Test template replacement
    const testUrl = 'https://example.com/api?timestamp={{timestamp}}&sign={{sign}}';
    const replacedUrl = replaceTemplateVariables(testUrl, result.environment);
    console.log('Original URL:', testUrl);
    console.log('Replaced URL:', replacedUrl);
  }
}

test().catch(console.error);