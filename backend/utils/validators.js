function validatePhone(phone) {
  if (!phone) return false;
  const phoneRegex = /^1[3-9]\d{9}$/;
  return phoneRegex.test(phone);
}

function validatePhoneWithMessage(phone) {
  if (!phone) {
    return { valid: false, message: '手机号不能为空' };
  }
  const phoneRegex = /^1[3-9]\d{9}$/;
  if (!phoneRegex.test(phone)) {
    return { valid: false, message: '请输入正确的11位手机号' };
  }
  return { valid: true };
}

module.exports = { validatePhone, validatePhoneWithMessage };
