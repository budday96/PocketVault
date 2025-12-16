import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PinInput from '../components/PinInput';
import PinManagerService from '../services/pinManager';

const ChangePINScreen = ({ navigation }) => {
  const [step, setStep] = useState(1); // 1: old PIN, 2: new PIN, 3: confirm new PIN
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleOldPinComplete = async (enteredPin) => {
    try {
      setLoading(true);
      
      // Verify old PIN
      const isValid = await PinManagerService.verifyPin(enteredPin);
      
      if (isValid) {
        setOldPin(enteredPin);
        setStep(2);
        setError(false);
      } else {
        setError(true);
        Alert.alert('PIN Salah', 'PIN lama yang Anda masukkan salah');
      }
      
      setLoading(false);
    } catch (err) {
      console.error('Error verifying old PIN:', err);
      setError(true);
      setLoading(false);
      Alert.alert('Error', 'Terjadi kesalahan saat verifikasi PIN');
    }
  };

  const handleNewPinComplete = (enteredPin) => {
    // Validasi PIN
    if (!PinManagerService.validatePin(enteredPin)) {
      setError(true);
      Alert.alert('Error', 'PIN harus 6 digit angka');
      return;
    }

    // Check if same as old PIN
    if (enteredPin === oldPin) {
      setError(true);
      Alert.alert('Error', 'PIN baru tidak boleh sama dengan PIN lama');
      return;
    }

    setNewPin(enteredPin);
    setStep(3);
    setError(false);
  };

  const handleConfirmPinComplete = async (enteredPin) => {
    try {
      // Check if matches new PIN
      if (enteredPin !== newPin) {
        setError(true);
        Alert.alert(
          'PIN Tidak Cocok',
          'PIN konfirmasi tidak sama dengan PIN baru. Silakan coba lagi.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Back to step 2
                setStep(2);
                setNewPin('');
              }
            }
          ]
        );
        return;
      }

      // PIN matches, update
      setLoading(true);
      await PinManagerService.setupPin(newPin);
      setLoading(false);

      // Success
      Alert.alert(
        'Berhasil!',
        'PIN Master berhasil diubah. Gunakan PIN baru untuk membuka aplikasi.',
        [
          {
            text: 'OK',
            onPress: () => {
              navigation.goBack();
            }
          }
        ]
      );
    } catch (err) {
      console.error('Error changing PIN:', err);
      setError(true);
      setLoading(false);
      Alert.alert('Error', 'Gagal mengubah PIN');
    }
  };

  const handleClear = () => {
    setError(false);
  };

  const getTitle = () => {
    switch (step) {
      case 1:
        return 'Masukkan PIN Lama';
      case 2:
        return 'Masukkan PIN Baru';
      case 3:
        return 'Konfirmasi PIN Baru';
      default:
        return '';
    }
  };

  const getSubtitle = () => {
    switch (step) {
      case 1:
        return 'Verifikasi PIN lama Anda terlebih dahulu';
      case 2:
        return 'Buat PIN baru (6 digit)';
      case 3:
        return 'Masukkan kembali PIN baru untuk konfirmasi';
      default:
        return '';
    }
  };

  const getIcon = () => {
    switch (step) {
      case 1:
        return '🔐';
      case 2:
        return '🔑';
      case 3:
        return '✅';
      default:
        return '🔒';
    }
  };

  const handlePinComplete = (pin) => {
    switch (step) {
      case 1:
        handleOldPinComplete(pin);
        break;
      case 2:
        handleNewPinComplete(pin);
        break;
      case 3:
        handleConfirmPinComplete(pin);
        break;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Memproses...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.icon}>{getIcon()}</Text>
          <Text style={styles.title}>{getTitle()}</Text>
          <Text style={styles.subtitle}>{getSubtitle()}</Text>
        </View>

        {/* Progress Indicator */}
        <View style={styles.progressContainer}>
          <View style={[styles.progressDot, step >= 1 && styles.progressDotActive]} />
          <View style={[styles.progressLine, step >= 2 && styles.progressLineActive]} />
          <View style={[styles.progressDot, step >= 2 && styles.progressDotActive]} />
          <View style={[styles.progressLine, step >= 3 && styles.progressLineActive]} />
          <View style={[styles.progressDot, step >= 3 && styles.progressDotActive]} />
        </View>

        <View style={styles.progressLabels}>
          <Text style={styles.progressLabel}>Verifikasi</Text>
          <Text style={styles.progressLabel}>PIN Baru</Text>
          <Text style={styles.progressLabel}>Konfirmasi</Text>
        </View>

        {/* PIN Input */}
        <View style={styles.pinContainer}>
          <PinInput
            key={step} // Force re-render on step change
            onComplete={handlePinComplete}
            error={error}
            onClear={handleClear}
          />
        </View>

        {/* Info */}
        <View style={styles.infoContainer}>
          {step === 2 && (
            <Text style={styles.infoText}>
              💡 Pastikan PIN baru mudah diingat tapi sulit ditebak
            </Text>
          )}
          {step === 3 && (
            <Text style={styles.infoText}>
              🔄 Pastikan PIN yang Anda masukkan sama dengan PIN baru
            </Text>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  icon: {
    fontSize: 80,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ddd',
  },
  progressDotActive: {
    backgroundColor: '#007AFF',
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  progressLine: {
    width: 40,
    height: 2,
    backgroundColor: '#ddd',
    marginHorizontal: 8,
  },
  progressLineActive: {
    backgroundColor: '#007AFF',
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  progressLabel: {
    fontSize: 11,
    color: '#999',
    textAlign: 'center',
  },
  pinContainer: {
    marginBottom: 40,
  },
  infoContainer: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  infoText: {
    fontSize: 14,
    color: '#007AFF',
    textAlign: 'center',
    marginBottom: 8,
  },
});

export default ChangePINScreen;