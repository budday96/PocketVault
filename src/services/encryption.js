import * as Crypto from 'expo-crypto';
import CryptoJS from 'crypto-js';
import * as SecureStore from 'expo-secure-store';

const MASTER_KEY_NAME = 'POCKET_VAULT_MASTER_KEY';
const SALT_KEY_NAME = 'POCKET_VAULT_SALT';

class EncryptionService {
  constructor() {
    this.masterKey = null;
  }

  // Generate master key saat pertama kali setup
  async generateMasterKey() {
    try {
      const randomBytes = await Crypto.getRandomBytesAsync(32);
      const masterKey = this.bytesToHex(randomBytes);
      await SecureStore.setItemAsync(MASTER_KEY_NAME, masterKey);
      this.masterKey = masterKey;
      return masterKey;
    } catch (error) {
      console.error('Error generating master key:', error);
      throw error;
    }
  }

  // Get atau create master key
  async getMasterKey() {
    if (this.masterKey) return this.masterKey;

    try {
      let masterKey = await SecureStore.getItemAsync(MASTER_KEY_NAME);
      
      if (!masterKey) {
        masterKey = await this.generateMasterKey();
      }
      
      this.masterKey = masterKey;
      return masterKey;
    } catch (error) {
      console.error('Error getting master key:', error);
      throw error;
    }
  }

  // Generate salt untuk PIN
  async generateSalt() {
    try {
      const randomBytes = await Crypto.getRandomBytesAsync(16);
      const salt = this.bytesToHex(randomBytes);
      await SecureStore.setItemAsync(SALT_KEY_NAME, salt);
      return salt;
    } catch (error) {
      console.error('Error generating salt:', error);
      throw error;
    }
  }

  // Get salt
  async getSalt() {
    try {
      let salt = await SecureStore.getItemAsync(SALT_KEY_NAME);
      
      if (!salt) {
        salt = await this.generateSalt();
      }
      
      return salt;
    } catch (error) {
      console.error('Error getting salt:', error);
      throw error;
    }
  }

  // Hash PIN dengan salt
  async hashPin(pin) {
    try {
      const salt = await this.getSalt();
      const hash = CryptoJS.SHA256(pin + salt).toString();
      return hash;
    } catch (error) {
      console.error('Error hashing PIN:', error);
      throw error;
    }
  }

  // Verify PIN
  async verifyPin(inputPin, storedHash) {
    try {
      const inputHash = await this.hashPin(inputPin);
      return inputHash === storedHash;
    } catch (error) {
      console.error('Error verifying PIN:', error);
      throw error;
    }
  }

  // Encrypt text data (untuk akun, notes, dll)
  async encryptText(text) {
    try {
      const masterKey = await this.getMasterKey();
      const encrypted = CryptoJS.AES.encrypt(text, masterKey).toString();
      return encrypted;
    } catch (error) {
      console.error('Error encrypting text:', error);
      throw error;
    }
  }

  // Decrypt text data
  async decryptText(encryptedText) {
    try {
      const masterKey = await this.getMasterKey();
      const decrypted = CryptoJS.AES.decrypt(encryptedText, masterKey);
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      console.error('Error decrypting text:', error);
      throw error;
    }
  }

  // Encrypt file (untuk gambar, video, dokumen)
  async encryptFile(base64Data) {
    try {
      const masterKey = await this.getMasterKey();
      const encrypted = CryptoJS.AES.encrypt(base64Data, masterKey).toString();
      return encrypted;
    } catch (error) {
      console.error('Error encrypting file:', error);
      throw error;
    }
  }

  // Decrypt file
  async decryptFile(encryptedData) {
    try {
      const masterKey = await this.getMasterKey();
      const decrypted = CryptoJS.AES.decrypt(encryptedData, masterKey);
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      console.error('Error decrypting file:', error);
      throw error;
    }
  }

  // Helper: bytes to hex
  bytesToHex(bytes) {
    return Array.from(bytes)
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  // Clear semua keys (untuk reset app)
  async clearAllKeys() {
    try {
      await SecureStore.deleteItemAsync(MASTER_KEY_NAME);
      await SecureStore.deleteItemAsync(SALT_KEY_NAME);
      this.masterKey = null;
    } catch (error) {
      console.error('Error clearing keys:', error);
      throw error;
    }
  }
}

export default new EncryptionService();