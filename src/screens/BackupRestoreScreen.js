import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import DatabaseService from '../services/database';
import EncryptionService from '../services/encryption';

const BackupRestoreScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [backupInfo, setBackupInfo] = useState(null);

  const createBackup = async () => {
    try {
      setLoading(true);
      
      // Get all data from database
      const accounts = await DatabaseService.getAccounts();
      const notes = await DatabaseService.getNotes();
      const images = await DatabaseService.getImages();
      const videos = await DatabaseService.getVideos();
      const documents = await DatabaseService.getDocuments();
      
      // Create backup object
      const backup = {
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        data: {
          accounts,
          notes,
          images,
          videos,
          documents,
        },
        stats: {
          totalAccounts: accounts.length,
          totalNotes: notes.length,
          totalImages: images.length,
          totalVideos: videos.length,
          totalDocuments: documents.length,
        },
      };
      
      // Convert to JSON
      const backupJson = JSON.stringify(backup, null, 2);
      
      // Encrypt backup (optional but recommended)
      const encryptedBackup = await EncryptionService.encryptText(backupJson);
      
      // Save to file
      const fileName = `PocketVault_Backup_${Date.now()}.pvb`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      await FileSystem.writeAsStringAsync(fileUri, encryptedBackup);
      
      setLoading(false);
      
      // Share file
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        Alert.alert(
          'Backup Berhasil',
          'Backup telah dibuat. Simpan file ini di tempat yang aman!',
          [
            { text: 'Batal', style: 'cancel' },
            {
              text: 'Bagikan',
              onPress: async () => {
                await Sharing.shareAsync(fileUri);
              },
            },
          ]
        );
      } else {
        Alert.alert(
          'Backup Berhasil',
          `File backup tersimpan di:\n${fileUri}\n\nSimpan file ini di tempat yang aman!`
        );
      }
      
      setBackupInfo({
        fileName,
        timestamp: new Date().toLocaleString('id-ID'),
        totalItems: backup.stats.totalAccounts + backup.stats.totalNotes + 
                    backup.stats.totalImages + backup.stats.totalVideos + 
                    backup.stats.totalDocuments,
      });
      
    } catch (error) {
      console.error('Error creating backup:', error);
      setLoading(false);
      Alert.alert('Error', 'Gagal membuat backup');
    }
  };

  const restoreBackup = async () => {
    try {
      Alert.alert(
        '⚠️ Restore Backup',
        'PERINGATAN: Restore akan menimpa semua data yang ada saat ini. Lanjutkan?',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Lanjutkan',
            style: 'destructive',
            onPress: performRestore,
          },
        ]
      );
    } catch (error) {
      console.error('Error in restore:', error);
    }
  };

  const performRestore = async () => {
    try {
      setLoading(true);
      
      // Pick backup file
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });
      
      if (result.canceled) {
        setLoading(false);
        return;
      }
      
      // Read file
      const encryptedBackup = await FileSystem.readAsStringAsync(result.assets[0].uri);
      
      // Decrypt
      const backupJson = await EncryptionService.decryptText(encryptedBackup);
      
      // Parse JSON
      const backup = JSON.parse(backupJson);
      
      // Validate backup structure
      if (!backup.version || !backup.data) {
        throw new Error('Invalid backup file');
      }
      
      // Clear current data
      await DatabaseService.resetDatabase();
      
      // Restore accounts
      if (backup.data.accounts && backup.data.accounts.length > 0) {
        for (const account of backup.data.accounts) {
          await DatabaseService.createAccount({
            site_name: account.site_name,
            username: account.username,
            password: account.password,
            note: account.note || '',
            logo_url: account.logo_url || '',
          });
        }
      }
      
      // Restore notes
      if (backup.data.notes && backup.data.notes.length > 0) {
        for (const note of backup.data.notes) {
          await DatabaseService.createNote({
            title: note.title,
            content: note.content,
          });
        }
      }
      
      // Note: Images, videos, and documents need their encrypted files
      // For now, we only restore metadata
      // In production, you'd need to include the actual encrypted files
      
      setLoading(false);
      
      Alert.alert(
        'Restore Berhasil',
        `Data berhasil di-restore!\n\n` +
        `Akun: ${backup.data.accounts?.length || 0}\n` +
        `Catatan: ${backup.data.notes?.length || 0}\n\n` +
        `Note: Media files (gambar, video, dokumen) harus di-restore secara manual.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
      
    } catch (error) {
      console.error('Error restoring backup:', error);
      setLoading(false);
      Alert.alert(
        'Error',
        'Gagal restore backup. Pastikan file backup valid dan tidak corrupt.'
      );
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
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="cloud-upload" size={64} color="#007AFF" />
          <Text style={styles.headerTitle}>Backup & Restore</Text>
          <Text style={styles.headerSubtitle}>
            Amankan data Anda dengan backup
          </Text>
        </View>

        {/* Backup Info */}
        {backupInfo && (
          <View style={styles.infoCard}>
            <View style={styles.infoHeader}>
              <Ionicons name="checkmark-circle" size={24} color="#34C759" />
              <Text style={styles.infoTitle}>Backup Terakhir</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>File:</Text>
              <Text style={styles.infoValue}>{backupInfo.fileName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Waktu:</Text>
              <Text style={styles.infoValue}>{backupInfo.timestamp}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Total Item:</Text>
              <Text style={styles.infoValue}>{backupInfo.totalItems}</Text>
            </View>
          </View>
        )}

        {/* Backup Button */}
        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            styles.backupButton,
            pressed && styles.actionButtonPressed,
          ]}
          onPress={createBackup}
        >
          <View style={styles.buttonContent}>
            <Ionicons name="cloud-upload-outline" size={32} color="#fff" />
            <View style={styles.buttonTextContainer}>
              <Text style={styles.buttonTitle}>Buat Backup Baru</Text>
              <Text style={styles.buttonSubtitle}>
                Backup semua data akun dan catatan
              </Text>
            </View>
          </View>
        </Pressable>

        {/* Restore Button */}
        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            styles.restoreButton,
            pressed && styles.actionButtonPressed,
          ]}
          onPress={restoreBackup}
        >
          <View style={styles.buttonContent}>
            <Ionicons name="cloud-download-outline" size={32} color="#fff" />
            <View style={styles.buttonTextContainer}>
              <Text style={styles.buttonTitle}>Restore dari Backup</Text>
              <Text style={styles.buttonSubtitle}>
                Kembalikan data dari file backup
              </Text>
            </View>
          </View>
        </Pressable>

        {/* Info Cards */}
        <View style={styles.tipsContainer}>
          <Text style={styles.tipsTitle}>💡 Tips Penting</Text>
          
          <View style={styles.tipCard}>
            <Ionicons name="shield-checkmark" size={20} color="#007AFF" />
            <Text style={styles.tipText}>
              Backup terenkripsi dengan aman menggunakan master key Anda
            </Text>
          </View>
          
          <View style={styles.tipCard}>
            <Ionicons name="time" size={20} color="#34C759" />
            <Text style={styles.tipText}>
              Buat backup secara rutin, minimal 1x seminggu
            </Text>
          </View>
          
          <View style={styles.tipCard}>
            <Ionicons name="folder" size={20} color="#FF9500" />
            <Text style={styles.tipText}>
              Simpan file backup di tempat aman (cloud storage, USB drive)
            </Text>
          </View>
          
          <View style={styles.tipCard}>
            <Ionicons name="warning" size={20} color="#FF3B30" />
            <Text style={styles.tipText}>
              Media files (gambar, video, dokumen) harus di-backup manual
            </Text>
          </View>
        </View>

        {/* Format Info */}
        <View style={styles.formatCard}>
          <Text style={styles.formatTitle}>Format Backup</Text>
          <Text style={styles.formatText}>
            • Format: .pvb (Pocket Vault Backup)
          </Text>
          <Text style={styles.formatText}>
            • Enkripsi: AES-256
          </Text>
          <Text style={styles.formatText}>
            • Konten: Akun, Catatan, Metadata Media
          </Text>
          <Text style={styles.formatText}>
            • Tidak Termasuk: Encrypted media files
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
    paddingBottom: 40,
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
    marginBottom: 32,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: '#F0FFF4',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#34C759',
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoTitle: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#34C759',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  actionButton: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  actionButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  backupButton: {
    backgroundColor: '#007AFF',
  },
  restoreButton: {
    backgroundColor: '#34C759',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonTextContainer: {
    marginLeft: 16,
    flex: 1,
  },
  buttonTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  buttonSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  tipsContainer: {
    marginTop: 24,
  },
  tipsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tipText: {
    marginLeft: 12,
    flex: 1,
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  formatCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  formatTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  formatText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    lineHeight: 20,
  },
});

export default BackupRestoreScreen;