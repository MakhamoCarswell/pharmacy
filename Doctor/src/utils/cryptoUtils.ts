// Note: This is a simple implementation. For production, use a more secure method.

const CRYPTO_KEY = import.meta.env.VITE_CRYPTO_KEY || 'default-secure-key';

export const encryptData = (data: string): string => {
  try {
    return btoa(encodeURIComponent(data).split('').map((char) => 
      String.fromCharCode(char.charCodeAt(0) + CRYPTO_KEY.length)
    ).join(''));
  } catch (error) {
    console.error('Encryption failed:', error);
    return data;
  }
};

export const decryptData = (encrypted: string): string => {
  try {
    return decodeURIComponent(atob(encrypted).split('').map((char) => 
      String.fromCharCode(char.charCodeAt(0) - CRYPTO_KEY.length)
    ).join(''));
  } catch (error) {
    console.error('Decryption failed:', error);
    return encrypted;
  }
};