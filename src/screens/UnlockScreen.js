import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PinInput from '../components/PinInput';
import PinManagerService from '../services/pinManager';

const UnlockScreen = ({ navigation }) => {
  const [error, setError] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const MAX_ATTEMPTS = 5;

  const handlePinComplete = async (enteredPin) => {
    try {
      // Verify PIN
      const isValid = await PinManagerService.verifyPin(enteredPin);

      if (isValid) {
        // PIN benar, masuk ke Home
        setError(false);
        setAttempts(0);
        
        navigation.reset({
          index: 0,
          routes: [{ name: 'Home' }],
        });
      } else {
        // PIN salah
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        setError(true);

        if (newAttempts >= MAX_ATTEMPTS) {
          Alert.alert(
            'Terlalu Banyak Percobaan',
            'Anda telah mencoba terlalu banyak. Aplikasi akan ditutup.',
            [
              {
                text: 'OK',
                onPress: () => {
                  // Dalam produksi, Anda bisa menambahkan delay atau fitur keamanan lain
                  setAttempts(0);
                }
              }
            ]
          );
        } else {
          Alert.alert(
            'PIN Salah',
            `PIN yang Anda masukkan salah. Sisa percobaan: ${MAX_ATTEMPTS - newAttempts}`,
            [{ text: 'OK' }]
          );
        }
      }
    } catch (err) {
      console.error('Error verifying PIN:', err);
      setError(true);
      Alert.alert('Error', 'Terjadi kesalahan saat verifikasi PIN');
    }
  };

  const handleClear = () => {
    setError(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.icon}>🔐</Text>
          <Text style={styles.title}>Pocket Vault</Text>
          <Text style={styles.subtitle}>
            Masukkan PIN untuk membuka aplikasi
          </Text>
        </View>

        {/* PIN Input */}
        <View style={styles.pinContainer}>
          <PinInput
            onComplete={handlePinComplete}
            error={error}
            onClear={handleClear}
          />
        </View>

        {/* Attempts Counter */}
        {attempts > 0 && (
          <View style={styles.attemptsContainer}>
            <Text style={styles.attemptsText}>
              ⚠️ Sisa percobaan: {MAX_ATTEMPTS - attempts}
            </Text>
          </View>
        )}

        {/* Info */}
        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>
            🔒 Data Anda terenkripsi dan aman
          </Text>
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
  header: {
    alignItems: 'center',
    marginBottom: 60,
  },
  icon: {
    fontSize: 80,
    marginBottom: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  pinContainer: {
    marginBottom: 40,
  },
  attemptsContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  attemptsText: {
    fontSize: 14,
    color: '#FF3B30',
    fontWeight: '600',
  },
  infoContainer: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  infoText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 8,
  },
});

export default UnlockScreen;