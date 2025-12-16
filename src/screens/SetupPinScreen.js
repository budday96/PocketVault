import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PinInput from '../components/PinInput';
import PinManagerService from '../services/pinManager';

const SetupPinScreen = ({ navigation }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handlePinComplete = async (enteredPin) => {
    try {
      // Validasi PIN
      if (!PinManagerService.validatePin(enteredPin)) {
        setError(true);
        Alert.alert('Error', 'PIN harus 6 digit angka');
        return;
      }

      // Simpan PIN sementara untuk konfirmasi
      setPin(enteredPin);
      
      // Navigate ke konfirmasi PIN
      navigation.navigate('ConfirmPin', { pin: enteredPin });
    } catch (err) {
      console.error('Error in setup PIN:', err);
      setError(true);
      Alert.alert('Error', 'Terjadi kesalahan saat setup PIN');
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
          <Text style={styles.icon}>🔒</Text>
          <Text style={styles.title}>Setup PIN</Text>
          <Text style={styles.subtitle}>
            Buat PIN 6 digit untuk mengamankan aplikasi Anda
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

        {/* Info */}
        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>
            ℹ️ PIN ini akan digunakan untuk membuka aplikasi
          </Text>
          <Text style={styles.infoText}>
            Pastikan Anda mengingat PIN ini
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
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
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

export default SetupPinScreen;