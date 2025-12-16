import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DatabaseService from '../services/database';

const SettingsScreen = ({ navigation }) => {
  const [darkMode, setDarkMode] = useState(false);
  const [autoLock, setAutoLock] = useState(true);
  const [autoLockTime, setAutoLockTime] = useState(5);
  const [stats, setStats] = useState({
    accounts: 0,
    notes: 0,
    images: 0,
    videos: 0,
    documents: 0,
  });

  useEffect(() => {
    loadSettings();
    loadStats();
  }, []);

  const loadSettings = async () => {
    try {
      const darkModeValue = await AsyncStorage.getItem('dark_mode');
      const autoLockValue = await AsyncStorage.getItem('auto_lock');
      const autoLockTimeValue = await AsyncStorage.getItem('auto_lock_time');
      
      if (darkModeValue !== null) setDarkMode(darkModeValue === 'true');
      if (autoLockValue !== null) setAutoLock(autoLockValue === 'true');
      if (autoLockTimeValue !== null) setAutoLockTime(parseInt(autoLockTimeValue));
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const loadStats = async () => {
    try {
      const accounts = await DatabaseService.getAccounts();
      const notes = await DatabaseService.getNotes();
      const images = await DatabaseService.getImages();
      const videos = await DatabaseService.getVideos();
      const documents = await DatabaseService.getDocuments();
      
      setStats({
        accounts: accounts.length,
        notes: notes.length,
        images: images.length,
        videos: videos.length,
        documents: documents.length,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleDarkModeToggle = async (value) => {
    setDarkMode(value);
    await AsyncStorage.setItem('dark_mode', value.toString());
    Alert.alert('Info', 'Dark mode akan diterapkan setelah restart app');
  };

  const handleAutoLockToggle = async (value) => {
    setAutoLock(value);
    await AsyncStorage.setItem('auto_lock', value.toString());
  };

  const handleChangePIN = () => {
    navigation.navigate('ChangePIN');
  };

  const handleBackupData = () => {
    navigation.navigate('BackupRestore');
  };

  const handleClearAllData = () => {
    Alert.alert(
      '⚠️ Hapus Semua Data',
      'PERINGATAN: Ini akan menghapus SEMUA data termasuk akun, catatan, gambar, video, dan dokumen. Aksi ini TIDAK DAPAT dibatalkan!',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Konfirmasi Hapus',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Konfirmasi Terakhir',
              'Apakah Anda BENAR-BENAR yakin? Semua data akan hilang permanen.',
              [
                { text: 'Batal', style: 'cancel' },
                {
                  text: 'Ya, Hapus Semua',
                  style: 'destructive',
                  onPress: confirmClearAllData,
                },
              ]
            );
          },
        },
      ]
    );
  };

  const confirmClearAllData = async () => {
    try {
      // Reset database
      await DatabaseService.resetDatabase();
      
      // Clear secure storage
      // Note: Keep PIN so user can still login
      
      Alert.alert(
        'Sukses',
        'Semua data telah dihapus. App akan restart.',
        [
          {
            text: 'OK',
            onPress: () => {
              // In production, you might want to restart the app
              navigation.reset({
                index: 0,
                routes: [{ name: 'Home' }],
              });
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error clearing data:', error);
      Alert.alert('Error', 'Gagal menghapus data');
    }
  };

  const handleAbout = () => {
    Alert.alert(
      'Tentang Pocket Vault',
      'Pocket Vault v1.0.0\n\n' +
      'Aplikasi penyimpanan aman dengan enkripsi AES-256.\n\n' +
      'Dibuat dengan ❤️ menggunakan React Native & Expo.\n\n' +
      '© 2024 Pocket Vault',
      [{ text: 'OK' }]
    );
  };

  const SettingItem = ({ icon, title, subtitle, onPress, rightElement, danger }) => (
    <Pressable
      style={({ pressed }) => [
        styles.settingItem,
        pressed && styles.settingItemPressed,
      ]}
      onPress={onPress}
    >
      <View style={[styles.iconContainer, danger && styles.iconContainerDanger]}>
        <Ionicons name={icon} size={24} color={danger ? '#FF3B30' : '#007AFF'} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingTitle, danger && styles.settingTitleDanger]}>
          {title}
        </Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {rightElement || (
        <Ionicons name="chevron-forward" size={20} color="#999" />
      )}
    </Pressable>
  );

  const StatItem = ({ icon, label, count, color }) => (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={styles.statCount}>{count}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  const totalItems = stats.accounts + stats.notes + stats.images + stats.videos + stats.documents;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="settings" size={48} color="#007AFF" />
          <Text style={styles.headerTitle}>Pengaturan</Text>
          <Text style={styles.headerSubtitle}>Kelola aplikasi Anda</Text>
        </View>

        {/* Stats Overview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ringkasan Data</Text>
          <View style={styles.statsGrid}>
            <StatItem icon="key" label="Akun" count={stats.accounts} color="#007AFF" />
            <StatItem icon="document-text" label="Catatan" count={stats.notes} color="#34C759" />
            <StatItem icon="image" label="Gambar" count={stats.images} color="#FF9500" />
            <StatItem icon="videocam" label="Video" count={stats.videos} color="#FF3B30" />
            <StatItem icon="folder" label="Dokumen" count={stats.documents} color="#5856D6" />
          </View>
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total Item</Text>
            <Text style={styles.totalCount}>{totalItems}</Text>
          </View>
        </View>

        {/* Security Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Keamanan</Text>
          
          <SettingItem
            icon="lock-closed"
            title="Ganti PIN Master"
            subtitle="Ubah PIN untuk membuka aplikasi"
            onPress={handleChangePIN}
          />
          
          <SettingItem
            icon="time"
            title="Auto Lock"
            subtitle={autoLock ? `Aktif (${autoLockTime} menit)` : 'Nonaktif'}
            rightElement={
              <Switch
                value={autoLock}
                onValueChange={handleAutoLockToggle}
                trackColor={{ false: '#ccc', true: '#007AFF' }}
                thumbColor="#fff"
              />
            }
          />
        </View>

        {/* Data Management */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Manajemen Data</Text>
          
          <SettingItem
            icon="cloud-upload"
            title="Backup & Restore"
            subtitle="Backup atau restore data Anda"
            onPress={handleBackupData}
          />
          
          <SettingItem
            icon="trash"
            title="Hapus Semua Data"
            subtitle="Hapus semua data vault (tidak termasuk PIN)"
            onPress={handleClearAllData}
            danger
          />
        </View>

        {/* Appearance */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tampilan</Text>
          
          <SettingItem
            icon="moon"
            title="Dark Mode"
            subtitle="Tema gelap untuk aplikasi"
            rightElement={
              <Switch
                value={darkMode}
                onValueChange={handleDarkModeToggle}
                trackColor={{ false: '#ccc', true: '#007AFF' }}
                thumbColor="#fff"
              />
            }
          />
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tentang</Text>
          
          <SettingItem
            icon="information-circle"
            title="Tentang Aplikasi"
            subtitle="Versi 1.0.0"
            onPress={handleAbout}
          />
          
          <SettingItem
            icon="shield-checkmark"
            title="Kebijakan Privasi"
            subtitle="Lihat kebijakan privasi"
            onPress={() => Alert.alert('Info', 'Kebijakan privasi akan ditampilkan')}
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Pocket Vault v1.0.0</Text>
          <Text style={styles.footerText}>Doyok Developer &C </Text>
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
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 12,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statCount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
  },
  totalCard: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  totalCount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  settingItemPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F0F8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconContainerDanger: {
    backgroundColor: '#FFF0F0',
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  settingTitleDanger: {
    color: '#FF3B30',
  },
  settingSubtitle: {
    fontSize: 13,
    color: '#999',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    marginVertical: 2,
  },
});

export default SettingsScreen;