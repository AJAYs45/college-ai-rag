import bcrypt

def verify_password(plain_password: str, hashed_password: str) -> bool:
    # प्लॅन पासवर्ड आणि हॅश तपासून पाहणे
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def hash_password(password: str) -> str:
    # 72 बाइट्सची मर्यादा सांभाळून थेट bcrypt वापरून पासवर्ड हॅश करणे
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode('utf-8')