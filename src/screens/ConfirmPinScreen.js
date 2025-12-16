import React, { useState } from 'react';
import { View, Text, StyleSheet,  Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PinInput from '../components/PinInput';
import PinManagerService from '../services/pinManager';

const ConfirmPinScreen = ({ route, navigation }) => {
  const { pin: originalPin } = route.params;
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const handlePinComplete = async (enteredPin) => {
    try {
      // Cek apakah PIN cocok
      if (enteredPin !== originalPin) {
        setError(true);
        Alert.alert(
          'PIN Tidak Cocok',
          'PIN yang Anda masukkan tidak sama. Silakan coba lagi.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Kembali ke setup PIN
                navigation.goBack();
              }
            }
          ]
        );
        return;
      }

      // PIN cocok, simpan ke database
      setLoading(true);
      await PinManagerService.setupPin(enteredPin);
      setLoading(false);

      // Sukses, navigate ke Home
      Alert.alert(
        'Berhasil!',
        'PIN berhasil dibuat. Aplikasi Anda sekarang terlindungi.',
        [
          {
            text: 'OK',
            onPress: () => {
              navigation.reset({
                index: 0,
                routes: [{ name: 'Home' }],
              });
            }
          }
        ]
      );
    } catch (err) {
      console.error('Error confirming PIN:', err);
      setError(true);
      setLoading(false);
      Alert.alert('Error', 'Terjadi kesalahan saat menyimpan PIN');
    }
  };

  const handleClear = () => {
    setError(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Menyimpan PIN...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.icon}>🔐</Text>
          <Text style={styles.title}>Konfirmasi PIN</Text>
          <Text style={styles.subtitle}>
            Masukkan kembali PIN untuk konfirmasi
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
            🔄 Pastikan PIN yang Anda masukkan sama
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#666',
  },
});

export default ConfirmPinScreen;