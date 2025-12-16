import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DatabaseService from '../../services/database';
import EncryptionService from '../../services/encryption';

const AccountFormScreen = ({ route, navigation }) => {
  const { mode, account } = route.params || { mode: 'add' };
  const isEditMode = mode === 'edit';

  const [siteName, setSiteName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [note, setNote] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    label: 'Kosong',
    color: '#ccc',
  });


  useEffect(() => {
    if (isEditMode && account) {
      setSiteName(account.site_name);
      setUsername(account.username);
      setPassword(account.password);
      setNote(account.note || '');
    }
  }, []);

  const validateForm = () => {
    if (!siteName.trim()) {
      Alert.alert('Error', 'Nama site/app harus diisi');
      return false;
    }
    if (!username.trim()) {
      Alert.alert('Error', 'Username harus diisi');
      return false;
    }
    if (!password.trim()) {
      Alert.alert('Error', 'Password harus diisi');
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      // Encrypt data
      const encryptedUsername = await EncryptionService.encryptText(username.trim());
      const encryptedPassword = await EncryptionService.encryptText(password.trim());
      const encryptedNote = note.trim() 
        ? await EncryptionService.encryptText(note.trim())
        : '';

      const accountData = {
        site_name: siteName.trim(),
        username: encryptedUsername,
        password: encryptedPassword,
        note: encryptedNote,
        logo_url: '', // TODO: Implement logo fetching
      };

      if (isEditMode) {
        await DatabaseService.updateAccount(account.id, accountData);
        Alert.alert('Sukses', 'Akun berhasil diupdate', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        await DatabaseService.createAccount(accountData);
        Alert.alert('Sukses', 'Akun berhasil ditambahkan', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error saving account:', error);
      setLoading(false);
      Alert.alert('Error', 'Gagal menyimpan akun');
    }
  };

  const generatePassword = () => {
    const length = 16;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let newPassword = '';
    for (let i = 0; i < length; i++) {
      newPassword += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    setPassword(newPassword);
    Alert.alert('Password Generated', 'Password kuat telah dibuat!');
  };

  const checkPasswordStrength = (pwd) => {
    let score = 0;

    if (pwd.length >= 8) score++;
    if (pwd.length >= 12) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (pwd.length === 0) {
      return { score: 0, label: 'Kosong', color: '#ccc' };
    }

    if (score <= 2) {
      return { score: 1, label: 'Lemah', color: '#FF3B30' };
    } else if (score <= 4) {
      return { score: 2, label: 'Sedang', color: '#FFCC00' };
    } else {
      return { score: 3, label: 'Kuat', color: '#34C759' };
    }
  };


  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Site/App Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Site/App Name <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.inputContainer}>
              <Ionicons name="globe-outline" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Contoh: Google, Facebook, Instagram"
                value={siteName}
                onChangeText={setSiteName}
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* Username */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Username/Email <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="username atau email@example.com"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Password <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#999" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Masukkan password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setPasswordStrength(checkPasswordStrength(text));
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color="#999"
                />
              </Pressable>
            </View>
            
            {/* Generate Password Button */}
            <Pressable style={styles.generateButton} onPress={generatePassword}>
              <Ionicons name="refresh-outline" size={16} color="#007AFF" />
              <Text style={styles.generateButtonText}>Generate Strong Password </Text>
            </Pressable>

            {/* Password Strength Indicator */}
            <View style={styles.strengthContainer}>
              <View style={styles.strengthBarBackground}>
                <View
                  style={[
                    styles.strengthBarFill,
                    {
                      width: `${(passwordStrength.score / 3) * 100}%`,
                      backgroundColor: passwordStrength.color,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.strengthText, { color: passwordStrength.color }]}>
                Kekuatan Password: {passwordStrength.label}
              </Text>
            </View>
          </View>
          {/* Note */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Note (Opsional)</Text>
            <View style={[styles.inputContainer, styles.textAreaContainer]}>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Catatan tambahan untuk akun ini..."
                value={note}
                onChangeText={setNote}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </View>

          {/* Save Button */}
          <Pressable
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark" size={24} color="#fff" />
                <Text style={styles.saveButtonText}>
                  {isEditMode ? 'Update Akun' : 'Simpan Akun'}
                </Text>
              </>
            )}
          </Pressable>

          {/* Info */}
          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={20} color="#007AFF" />
            <Text style={styles.infoText}>
              Semua data akan dienkripsi dengan aman menggunakan AES-256
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  required: {
    color: '#FF3B30',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    paddingVertical: 16,
  },
  eyeButton: {
    padding: 8,
  },
  textAreaContainer: {
    alignItems: 'flex-start',
  },
  textArea: {
    minHeight: 100,
    paddingTop: 16,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingVertical: 8,
  },
  generateButtonText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  saveButton: {
    flexDirection: 'row',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  saveButtonDisabled: {
    backgroundColor: '#ccc',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#F0F8FF',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    alignItems: 'center',
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: '#007AFF',
  },
  strengthContainer: {
  marginTop: 8,
  },

  strengthBarBackground: {
    height: 8,
    width: '100%',
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },

  strengthBarFill: {
    height: '100%',
    borderRadius: 4,
  },

  strengthText: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '600',
  }

});

export default AccountFormScreen;