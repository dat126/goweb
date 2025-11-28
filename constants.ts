import { ApiRequest, PerfConfig } from './types';
import { v4 as uuidv4 } from 'uuid'; // Note: In a real app we'd use a library, here we simulate or use a simple generator if needed. But let's assume uuid is not available and write a simple one.

export const generateId = () => Math.random().toString(36).substring(2, 9);

export const DEFAULT_PERF_CONFIG: PerfConfig = {
  concurrency: 10,
  duration: 30,
  rampUp: 5,
  timeout: 5000,
};

const script = '// 获取当前时间并按 yyyymmddhhmmss 的格式格式化\n' +
    'const now = new Date();\n' +
    'const year = (\'0000\' + now.getFullYear()).slice(-4);\n' +
    'const month = (\'0\' + (now.getMonth() + 1)).slice(-2);\n' +
    'const day = (\'0\' + now.getDate()).slice(-2);\n' +
    'const hour = (\'0\' + now.getHours()).slice(-2);\n' +
    'const minute = (\'0\' + now.getMinutes()).slice(-2);\n' +
    'const second = (\'0\' + now.getSeconds()).slice(-2);\n' +
    'const timestamp = year + month + day + hour + minute + second;\n' +
    '\n' +
    '// 设置环境变量存储时间戳\n' +
    'pm.environment.set("timestamp", timestamp);\n' +
    '\n' +
    '\n' +
    '// 更高唯一性：毫秒时间戳 + 随机 8 位\n' +
    'const uniq = Date.now().toString() + Math.random().toString(36).slice(-8);\n' +
    'let agentOrderCode = \'T\' + uniq;\n' +
    '\n' +
    '// 设置环境变量\n' +
    'pm.environment.set("agentOrderCode", agentOrderCode);\n' +
    '\n' +
    '//从环境变量中获取\n' +
    'let agentCode = \'htjx1000\'\n' +
    'pm.environment.set("agentCode", agentCode);\n' +
    '\n' +
    '// 定义密钥\n' +
    'const secretKey = \'qx00xh5jouzn22t8sbs8ysrbzu289n4f\'\n' +
    '\n' +
    '// 拼接字符串用于签名\n' +
    'const stringToSign = timestamp + agentCode + secretKey;\n' +
    '\n' +
    '// 函数用于生成MD5散列\n' +
    'function md5(str) {\n' +
    '  return CryptoJS.MD5(str).toString(CryptoJS.enc.Hex).toLowerCase();\n' +
    '}\n' +
    '\n' +
    '// 生成拼接字符串的MD5散列\n' +
    'const sign = md5(stringToSign);\n' +
    '\n' +
    '// 设置环境变量存储签名\n' +
    'pm.environment.set("sign", sign);\n' +
    '\n' +
    '\n' +
    '// 获取body请求参数\n' +
    'var bodyData = pm.request.body.raw;\n' +
    '// JSON转换为对象\n' +
    'var body = JSON.parse(bodyData);\n' +
    'if(body.bodyInfo == undefined){\n' +
    '  return;\n' +
    '}\n' +
    '// 将生成的 agentOrderCode 写回 bodyInfo，确保占位符被真实值替换\n' +
    'body.bodyInfo.agentOrderCode = agentOrderCode;\n' +
    '// bodyInfo 转字符串\n' +
    'var  aa =JSON.stringify(body.bodyInfo)\n' +
    '//console.log(aa)\n' +
    '// des 加密\n' +
    'var data =encrypt(aa)\n' +
    '// bodyInfo 赋值为加密内容\n' +
    'body.bodyInfo= data\n' +
    '// 重新设置到 body里面\n' +
    'pm.request.body.update(JSON.stringify(body))\n' +
    '\n' +
    '\n' +
    'function generateRandomNumber() {\n' +
    '    var randomNum = \'\';\n' +
    '    for (var i = 0; i < 10; i++) {\n' +
    '      randomNum += Math.floor(Math.random() * 10);\n' +
    '    }\n' +
    '    return randomNum;\n' +
    '  }\n' +
    '// DES加密函数\n' +
    ' function encrypt(data) {\n' +
    '  // 将密钥转换为UTF-8编码的字节数组\n' +
    '  var key = CryptoJS.enc.Utf8.parse(secretKey);\n' +
    '\n' +
    '  // 使用DES算法对数据进行加密\n' +
    '  var encrypted = CryptoJS.DES.encrypt(data, key, {\n' +
    '      mode: CryptoJS.mode.ECB, // 使用ECB模式\n' +
    '      padding: CryptoJS.pad.Pkcs7 // 使用PKCS7填充方式\n' +
    '  });\n' +
    '  return encrypted.ciphertext.toString(CryptoJS.enc.Hex);\n' +
    ' // return encrypted.toString(); // 返回加密后的字符串\n' +
    '};\n' +
    '\n'

const  reqData = '{\n' +
    '    "authentication": {\n' +
    '        "timeStamp": "{{timestamp}}",\n' +
    '        "agentCode": "{{agentCode}}",\n' +
    '        "serviceName": "bookOrder",\n' +
    '        "sign": "{{sign}}"\n' +
    '    },\n' +
    '    "bodyInfo": {\n' +
    '        "agentOrderCode": "{{agentOrderCode}}",\n' +
    '        "autoPay": 0,\n' +
    '        "callBackUrl": "https://test.jiaximngtmc.com/vtour/resource/lytrain/callback/bookingCallback",\n' +
    '        "contactMobile": "18600000000",\n' +
    '        "contactName": "韦翠敏",\n' +
    '        "orderTime": "2025-11-30 14:17:49",\n' +
    '        "password": "test",\n' +
    '        "routes": [\n' +
    '            {\n' +
    '                "acceptNoSeat": 0,\n' +
    '                "arriveTime": "2025-12-09 17:28:00",\n' +
    '                "dayDiff": 1,\n' +
    '                "departTime": "2025-12-09 10:19:00",\n' +
    '                "fromStationCode": "BXP",\n' +
    '                "fromStationName": "北京西",\n' +
    '                "isQuietSeat": 0,\n' +
    '                "passengers": [\n' +
    '                    {\n' +
    '                        "mobile": "19528280621",\n' +
    '                        "papersNumber": "410928199608225121",\n' +
    '                        "papersType": "1",\n' +
    '                        "passengerName": "申晓杰",\n' +
    '                        "passengerType": 1,\n' +
    '                        "ticketPrice": "317"\n' +
    '                    }\n' +
    '                ],\n' +
    '                "routeType": 1,\n' +
    '                "seatClass": "硬座",\n' +
    '                "seatCode": "1",\n' +
    '                "ticketPrice": 317,\n' +
    '                "toStationCode": "WAR",\n' +
    '                "toStationName": "乌鲁木齐",\n' +
    '                "trainDate": "2025-12-09",\n' +
    '                "trainNumber": "Z69"\n' +
    '            }\n' +
    '        ],\n' +
    '        "username": "test"\n' +
    '    }\n' +
    '}'

export const INITIAL_REQUESTS: ApiRequest[] = [
  {
    id: 'req_1',
    name: '出票测试',
    method: 'POST',
    url: 'http://localhost:9088/api/foreignApi/allOperate',
    expectedResponseFormat: 'json',
    validateResponse: false,
    expectedResponseSample: '{\n  "code": "0000",\n  "message": "请求成功"\n}',
    headers: [
      { id: 'h_1', key: 'Accept', value: '*/*', enabled: true },
      { id: 'h_2', key: 'Content-Type', value: 'application/json', enabled: true },
      { id: 'h_3', key: 'Authorization', value: 'Bearer token123', enabled: false }
    ],
    params: [],
    bodyType: 'json',
    body: '',
    preScript: script,
    postScript: '// if (response.status === 200) {\n//   console.log("Success!");\n// }',
    perfConfig: { ...DEFAULT_PERF_CONFIG }
  },
  {
    id: 'req_2',
    name: '创建帖子 (Create Post)',
    method: 'POST',
    url: 'https://jsonplaceholder.typicode.com/posts',
    expectedResponseFormat: 'json',
    validateResponse: false,
    expectedResponseSample: '{\n  "id": 101\n}',
    headers: [
      { id: 'h_3', key: 'Content-Type', value: 'application/json', enabled: true }
    ],
    params: [],
    bodyType: 'json',
    body: '{\n  "title": "foo",\n  "body": "bar",\n  "userId": 1\n}',
    preScript: '',
    postScript: '',
    perfConfig: { ...DEFAULT_PERF_CONFIG, concurrency: 50 }
  }
];

export const METHOD_COLORS = {
  GET: 'text-green-400',
  POST: 'text-yellow-400',
  PUT: 'text-blue-400',
  DELETE: 'text-red-400',
  PATCH: 'text-purple-400',
};
