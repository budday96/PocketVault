import DatabaseService from './database';
import EncryptionService from './encryption';

const PIN_KEY = 'app_pin';
const SETUP_COMPLETE_KEY = 'pin_setup_complete';

class PinManagerService {
  // Cek apakah PIN sudah di-setup
  async isPinSetup() {
    try {
      const setupComplete = await DatabaseService.getSetting(SETUP_COMPLETE_KEY);
      return setupComplete === 'true';
    } catch (error) {
      console.error('Error checking PIN setup:', error);
      return false;
    }
  }

  // Setup PIN baru
  async setupPin(pin) {
    try {
      // Validasi PIN
      if (!this.validatePin(pin)) {
        throw new Error('PIN harus 6 digit angka');
      }

      // Hash PIN
      const hashedPin = await EncryptionService.hashPin(pin);

      // Simpan ke database
      await DatabaseService.saveSetting(PIN_KEY, hashedPin);
      await DatabaseService.saveSetting(SETUP_COMPLETE_KEY, 'true');

      console.log('PIN setup successfully');
      return true;
    } catch (error) {
      console.error('Error setting up PIN:', error);
      throw error;
    }
  }

  // Verify PIN
  async verifyPin(pin) {
    try {
      // Get stored PIN hash
      const storedHash = await DatabaseService.getSetting(PIN_KEY);
      
      if (!storedHash) {
        throw new Error('PIN belum di-setup');
      }

      // Verify
      const isValid = await EncryptionService.verifyPin(pin, storedHash);
      return isValid;
    } catch (error) {
      console.error('Error verifying PIN:', error);
      throw error;
    }
  }

  // Change PIN
  async changePin(oldPin, newPin) {
    try {
      // Verify old PIN
      const isOldPinValid = await this.verifyPin(oldPin);
      
      if (!isOldPinValid) {
        throw new Error('PIN lama tidak valid');
      }

      // Setup new PIN
      await this.setupPin(newPin);
      
      console.log('PIN changed successfully');
      return true;
    } catch (error) {
      console.error('Error changing PIN:', error);
      throw error;
    }
  }

  // Reset PIN (untuk development/testing)
  async resetPin() {
    try {
      await DatabaseService.saveSetting(PIN_KEY, '');
      await DatabaseService.saveSetting(SETUP_COMPLETE_KEY, 'false');
      console.log('PIN reset successfully');
      return true;
    } catch (error) {
      console.error('Error resetting PIN:', error);
      throw error;
    }
  }

  // Validate PIN format
  validatePin(pin) {
    // PIN harus 6 digit angka
    const pinRegex = /^\d{6}$/;
    return pinRegex.test(pin);
  }

  // Format PIN untuk display (masking)
  formatPinDisplay(pin) {
    return '•'.repeat(pin.length);
  }
}

export default new PinManagerService();