import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  Clipboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const AccountDetailScreen = ({ route, navigation }) => {
  const { account } = route.params;
  const [showPassword, setShowPassword] = useState(false);

  const copyToClipboard = (text, label) => {
    Clipboard.setString(text);
    Alert.alert('Copied!', `${label} berhasil di-copy`);
  };

  const handleEdit = () => {
    navigation.navigate('AccountForm', { mode: 'edit', account });
  };

  const InfoRow = ({ icon, label, value, copyable = false, secure = false }) => {
    const displayValue = secure && !showPassword ? '••••••••' : value;

    return (
      <View style={styles.infoRow}>
        <View style={styles.infoHeader}>
          <Ionicons name={icon} size={20} color="#007AFF" />
          <Text style={styles.infoLabel}>{label}</Text>
        </View>
        
        <View style={styles.infoValueContainer}>
          <Text style={[styles.infoValue, !value && styles.emptyValue]}>
            {value || 'Tidak ada'}
          </Text>
          
          {copyable && value && (
            <Pressable
              style={styles.copyButton}
              onPress={() => copyToClipboard(value, label)}
            >
              <Ionicons name="copy-outline" size={20} color="#007AFF" />
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Card */}
        <View style={styles.headerCard}>
          <View style={styles.logoContainer}>
            <Ionicons name="globe" size={40} color="#007AFF" />
          </View>
          <Text style={styles.siteName}>{account.site_name}</Text>
          <Text style={styles.createdDate}>
            Dibuat: {new Date(account.created_at).toLocaleDateString('id-ID')}
          </Text>
        </View>

        {/* Account Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informasi Akun</Text>
          
          <View style={styles.card}>
            <InfoRow
              icon="person-outline"
              label="Username/Email"
              value={account.username}
              copyable
            />
            
            <View style={styles.divider} />
            
            <InfoRow
              icon="lock-closed-outline"
              label="Password"
              value={account.password}
              copyable
              secure
            />
            
            {/* Show/Hide Password Toggle */}
            <Pressable
              style={styles.toggleButton}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={18}
                color="#007AFF"
              />
              <Text style={styles.toggleButtonText}>
                {showPassword ? 'Sembunyikan' : 'Tampilkan'} Password
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Note */}
        {account.note && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Catatan</Text>
            <View style={styles.card}>
              <Text style={styles.noteText}>{account.note}</Text>
            </View>
          </View>
        )}

        {/* Security Info */}
        <View style={styles.securityCard}>
          <Ionicons name="shield-checkmark" size={24} color="#34C759" />
          <View style={styles.securityInfo}>
            <Text style={styles.securityTitle}>Data Terenkripsi</Text>
            <Text style={styles.securityText}>
              Informasi ini tersimpan dengan enkripsi AES-256
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionsContainer}>
          <Pressable style={styles.editButton} onPress={handleEdit}>
            <Ionicons name="pencil" size={20} color="#fff" />
            <Text style={styles.editButtonText}>Edit Akun</Text>
          </Pressable>
        </View>

        {/* Metadata */}
        <View style={styles.metadata}>
          <Text style={styles.metadataText}>
            Terakhir diupdate: {new Date(account.updated_at).toLocaleString('id-ID')}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  headerCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: '#F0F8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  siteName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  createdDate: {
    fontSize: 14,
    color: '#999',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  infoRow: {
    marginBottom: 16,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoLabel: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  infoValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoValue: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  emptyValue: {
    color: '#999',
    fontStyle: 'italic',
  },
  copyButton: {
    padding: 8,
    marginLeft: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 16,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    paddingVertical: 12,
  },
  toggleButtonText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  noteText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
  },
  securityCard: {
    flexDirection: 'row',
    backgroundColor: '#F0FFF4',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  securityInfo: {
    flex: 1,
    marginLeft: 12,
  },
  securityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#34C759',
    marginBottom: 4,
  },
  securityText: {
    fontSize: 14,
    color: '#666',
  },
  actionsContainer: {
    marginBottom: 20,
  },
  editButton: {
    flexDirection: 'row',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  editButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  metadata: {
    alignItems: 'center',
    marginBottom: 20,
  },
  metadataText: {
    fontSize: 12,
    color: '#999',
  },
});

export default AccountDetailScreen;