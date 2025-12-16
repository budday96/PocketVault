import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
  Share,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system/legacy';
import DatabaseService from '../../services/database';
import FileManagerService from '../../services/fileManager';

const DocumentViewScreen = ({ route, navigation }) => {
  const { document } = route.params;
  
  const [documentUri, setDocumentUri] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showInfo, setShowInfo] = useState(true);

  useEffect(() => {
    loadDocument();
    setupHeader();
    checkUnlockTimer();
  }, []);

  const setupHeader = () => {
    navigation.setOptions({
      headerTitle: document.file_name.length > 20 
        ? document.file_name.substring(0, 20) + '...' 
        : document.file_name,
      headerRight: () => (
        <View style={styles.headerActions}>
          <Pressable onPress={handleShare} style={styles.headerButton}>
            <Ionicons name="share-outline" size={24} color="#007AFF" />
          </Pressable>
          <Pressable onPress={handleExport} style={styles.headerButton}>
            <Ionicons name="download-outline" size={24} color="#007AFF" />
          </Pressable>
        </View>
      ),
    });
  };

  const loadDocument = async () => {
    try {
      setLoading(true);
      
      let uri;
      if (document.decryptedPath) {
        uri = document.decryptedPath;
      } else {
        uri = await FileManagerService.decryptDocument(
          document.encrypted_path,
          document.file_name
        );
      }
      
      setDocumentUri(uri);
      setLoading(false);
    } catch (error) {
      console.error('Error loading document:', error);
      setLoading(false);
      Alert.alert('Error', 'Gagal memuat dokumen', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    }
  };

  const checkUnlockTimer = () => {
    if (!document.is_locked && document.unlock_until) {
      const unlockDate = new Date(document.unlock_until);
      const now = new Date();
      const remaining = unlockDate - now;
      
      if (remaining > 0) {
        const warningTime = remaining - (60 * 1000);
        
        if (warningTime > 0) {
          setTimeout(() => {
            Alert.alert(
              'Peringatan',
              'Dokumen akan terkunci kembali dalam 1 menit',
              [{ text: 'OK' }]
            );
          }, warningTime);
        }
        
        setTimeout(async () => {
          await handleRelock();
          Alert.alert(
            'Dokumen Terkunci',
            'Waktu unlock telah habis. Dokumen telah terkunci kembali.',
            [{ text: 'OK', onPress: () => navigation.goBack('DocumentList') }]
          );
        }, remaining);
      }
    }
  };

  const handleRelock = async () => {
    try {
      await DatabaseService.updateDocumentLockStatus(document.id, true, null);
      if (documentUri) {
        await FileManagerService.deleteFile(documentUri);
      }
    } catch (error) {
      console.error('Error re-locking document:', error);
    }
  };

  const handleShare = async () => {
    try {
      if (!documentUri) return;
      
      await Share.share({
        url: documentUri,
        message: `Sharing ${document.file_name} from Pocket Vault`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Error', 'Gagal membagikan dokumen');
    }
  };

  const handleExport = async () => {
    try {
      if (!documentUri) return;
      
      Alert.alert(
        'Export Dokumen',
        'Dokumen akan di-export. Lanjutkan?',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Export',
            onPress: async () => {
              try {
                const { status } = await MediaLibrary.requestPermissionsAsync();
                
                if (status !== 'granted') {
                  Alert.alert('Error', 'Permission denied');
                  return;
                }
                
                // Copy to Downloads or Documents folder
                const downloadPath = `${FileSystem.documentDirectory}${document.file_name}`;
                await FileSystem.copyAsync({
                  from: documentUri,
                  to: downloadPath,
                });
                
                Alert.alert(
                  'Sukses', 
                  `Dokumen berhasil di-export ke:\n${downloadPath}`
                );
              } catch (error) {
                console.error('Error exporting:', error);
                Alert.alert('Error', 'Gagal export dokumen');
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error in handleExport:', error);
    }
  };

  const handleLockAgain = () => {
    Alert.alert(
      'Kunci Kembali',
      'Kunci dokumen ini kembali?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Kunci',
          style: 'destructive',
          onPress: async () => {
            await handleRelock();
            Alert.alert('Sukses', 'Dokumen telah terkunci kembali', [
              { text: 'OK', onPress: () => navigation.goBack('DocumenList') }
            ]);
          },
        },
      ]
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getRemainingTime = () => {
    if (!document.unlock_until) return null;
    
    const unlockDate = new Date(document.unlock_until);
    const now = new Date();
    const remaining = unlockDate - now;
    
    if (remaining <= 0) return 'Expired';
    
    const minutes = Math.floor(remaining / (1000 * 60));
    const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
    
    return `${minutes}m ${seconds}s`;
  };

  const getFileTypeLabel = (fileType) => {
    if (fileType.includes('pdf')) return 'PDF Document';
    if (fileType.includes('word')) return 'Word Document';
    if (fileType.includes('sheet') || fileType.includes('excel')) return 'Excel Spreadsheet';
    return 'Document';
  };

  const canViewInWebView = (fileType) => {
    // WebView can render PDF well, but not Word/Excel
    return fileType.includes('pdf');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#5856D6" />
        <Text style={styles.loadingText}>Memuat dokumen...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Document Info */}
      {showInfo && (
        <View style={styles.infoContainer}>
          <View style={styles.infoRow}>
            <Ionicons name="document-text" size={16} color="#999" />
            <Text style={styles.infoText}>{getFileTypeLabel(document.file_type)}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Ionicons name="analytics" size={16} color="#999" />
            <Text style={styles.infoText}>{formatFileSize(document.file_size)}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Ionicons name="calendar" size={16} color="#999" />
            <Text style={styles.infoText}>{formatDate(document.created_at)}</Text>
          </View>
          
          {!document.is_locked && document.unlock_until && (
            <View style={styles.infoRow}>
              <Ionicons name="time" size={16} color="#FF9500" />
              <Text style={[styles.infoText, styles.timerText]}>
                Terkunci dalam: {getRemainingTime()}
              </Text>
            </View>
          )}
          
          <Pressable 
            style={styles.toggleInfoButton}
            onPress={() => setShowInfo(false)}
          >
            <Ionicons name="chevron-up" size={20} color="#999" />
          </Pressable>
        </View>
      )}

      {/* Document Viewer */}
      {documentUri && canViewInWebView(document.file_type) ? (
        <WebView
          source={{ uri: documentUri }}
          style={styles.webview}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.webviewLoading}>
              <ActivityIndicator size="large" color="#5856D6" />
            </View>
          )}
        />
      ) : (
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.previewContainer}>
            <Ionicons name="document-text" size={80} color="#5856D6" />
            <Text style={styles.previewTitle}>Preview Tidak Tersedia</Text>
            <Text style={styles.previewText}>
              Dokumen {getFileTypeLabel(document.file_type)} tidak dapat ditampilkan di aplikasi.
            </Text>
            <Text style={styles.previewText}>
              Gunakan tombol Export untuk menyimpan ke perangkat, lalu buka dengan aplikasi yang sesuai.
            </Text>
          </View>
        </ScrollView>
      )}

      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        {!showInfo && (
          <Pressable 
            style={styles.showInfoButton}
            onPress={() => setShowInfo(true)}
          >
            <Ionicons name="information-circle-outline" size={24} color="#5856D6" />
          </Pressable>
        )}
        
        {!document.is_locked && (
          <Pressable style={styles.lockButton} onPress={handleLockAgain}>
            <Ionicons name="lock-closed-outline" size={24} color="#FF3B30" />
            <Text style={styles.lockButtonText}>Kunci Lagi</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
  headerActions: {
    flexDirection: 'row',
    marginRight: 8,
  },
  headerButton: {
    padding: 8,
    marginHorizontal: 4,
  },
  infoContainer: {
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  timerText: {
    color: '#FF9500',
    fontWeight: '600',
  },
  toggleInfoButton: {
    alignSelf: 'center',
    marginTop: 8,
    padding: 4,
  },
  webview: {
    flex: 1,
  },
  webviewLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  previewContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  previewTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 12,
  },
  previewText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 24,
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  showInfoButton: {
    padding: 8,
  },
  lockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F0',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  lockButtonText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
});

export default DocumentViewScreen;