import CryptoJS from 'crypto-js'
import Md5 from './Md5'
import { getCryptoKeyString } from './cryptoKey.js'

//加密相关配置
let API_MD5_KEY = 'c45463907278405daf79993178ee3c3a'
let IV = 'ARONHAVELOTGIRLS'

export function encrypt(msg) {
  const key = CryptoJS.enc.Utf8.parse(getCryptoKeyString()) // 十六位十六进制数作为密钥
  const iv = CryptoJS.enc.Utf8.parse(IV) // 十六位十六进制数作为密钥偏移量
  let srcs = CryptoJS.enc.Utf8.parse(msg)
  let encrypted = CryptoJS.AES.encrypt(srcs, key, {
    iv: iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  })
  return encrypted.ciphertext.toString().toUpperCase()
}

export function decrypt(msg) {
  const key = CryptoJS.enc.Utf8.parse(getCryptoKeyString()) // 十六位十六进制数作为密钥
  const iv = CryptoJS.enc.Utf8.parse(IV) // 十六位十六进制数作为密钥偏移量
  let data = CryptoJS.enc.Hex.parse(msg)
  let srcs = CryptoJS.enc.Base64.stringify(data)
  let dectrypt = CryptoJS.AES.decrypt(srcs, key, {
    iv: iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  })
  return dectrypt.toString(CryptoJS.enc.Utf8).toString()
}

//签名
export function createSign(time, paramsStr) {
  let re = new Md5().hex_md5(paramsStr + API_MD5_KEY + paramsStr + time)
  return re.toLowerCase()
}
