import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import DatabaseService from '../../services/database';
import FileManagerService from '../../services/fileManager';

const DocumentListScreen = ({ navigation }) => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [showUnlockModal, setShowUnlockModal] = useState(false);

  useFocusEffect(
    useCallback(() => {
      requestPermissions();
      loadDocuments();
      checkUnlockedDocuments();
    }, [])
  );

  const requestPermissions = async () => {
    const permissions = await FileManagerService.requestPermissions();
    if (!permissions.media) {
      Alert.alert(
        'Permission Required',
        'Aplikasi membutuhkan akses untuk menyimpan dokumen'
      );
    }
  };

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const data = await DatabaseService.getDocuments();
      setDocuments(data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading documents:', error);
      setLoading(false);
      Alert.alert('Error', 'Gagal memuat dokumen');
    }
  };

  const checkUnlockedDocuments = async () => {
    try {
      const data = await DatabaseService.getDocuments();
      const now = new Date();
      
      for (const doc of data) {
        if (!doc.is_locked && doc.unlock_until) {
          const unlockDate = new Date(doc.unlock_until);
          if (now > unlockDate) {
            await DatabaseService.updateDocumentLockStatus(doc.id, true, null);
            await FileManagerService.deleteFile(doc.encrypted_path.replace('.enc', '_temp'));
          }
        }
      }
      loadDocuments();
    } catch (error) {
      console.error('Error checking unlocked documents:', error);
    }
  };

  const handlePickDocument = async () => {
    try {
      setUploading(true);
      const result = await FileManagerService.pickDocument();
      
      if (result) {
        await processAndEncryptDocument(
          result.uri,
          result.name,
          result.mimeType,
          result.size
        );
        
        loadDocuments();
        Alert.alert('Sukses', 'Dokumen berhasil ditambahkan ke vault');
      }
      
      setUploading(false);
    } catch (error) {
      console.error('Error picking document:', error);
      setUploading(false);
      Alert.alert('Error', 'Gagal menambahkan dokumen');
    }
  };

  const processAndEncryptDocument = async (uri, fileName, fileType, fileSize) => {
    try {
      const encryptedData = await FileManagerService.encryptAndSaveDocument(
        uri,
        fileName,
        fileType,
        fileSize
      );
      
      await DatabaseService.createDocument({
        original_path: uri,
        encrypted_path: encryptedData.encryptedPath,
        file_name: encryptedData.originalFileName,
        file_type: fileType,
        file_size: fileSize,
      });
      
      await FileManagerService.deleteOriginalFile(uri);
      
    } catch (error) {
      console.error('Error processing document:', error);
      throw error;
    }
  };

  const handleDocumentPress = (document) => {
    setSelectedDocument(document);
    
    if (document.is_locked) {
      setShowUnlockModal(true);
    } else {
      navigation.navigate('DocumentView', { document });
    }
  };

  const handleUnlockPermanent = async () => {
    try {
      setShowUnlockModal(false);
      setUploading(true);
      
      const tempPath = await FileManagerService.decryptDocument(
        selectedDocument.encrypted_path,
        selectedDocument.file_name
      );
      
      await DatabaseService.updateDocumentLockStatus(selectedDocument.id, false, null);
      
      setUploading(false);
      loadDocuments();
      
      navigation.navigate('DocumentView', { 
        document: { ...selectedDocument, is_locked: false, decryptedPath: tempPath }
      });
      
    } catch (error) {
      console.error('Error unlocking document:', error);
      setUploading(false);
      Alert.alert('Error', 'Gagal membuka dokumen');
    }
  };

  const handleUnlockTemporary = async (minutes) => {
    try {
      setShowUnlockModal(false);
      setUploading(true);
      
      const tempPath = await FileManagerService.decryptDocument(
        selectedDocument.encrypted_path,
        selectedDocument.file_name
      );
      
      const unlockUntil = new Date(Date.now() + minutes * 60 * 1000);
      
      await DatabaseService.updateDocumentLockStatus(
        selectedDocument.id,
        false,
        unlockUntil.toISOString()
      );
      
      // Set timer untuk auto re-lock
      setTimeout(async () => {
        await DatabaseService.updateDocumentLockStatus(selectedDocument.id, true, null);
        await FileManagerService.deleteFile(tempPath);
      }, minutes * 60 * 1000);
      
      setUploading(false);
      loadDocuments();
      
      Alert.alert(
        'Dokumen Terbuka',
        `Dokumen akan otomatis terkunci kembali dalam ${minutes} menit`,
        [
          {
            text: 'OK',
            onPress: () => {
              navigation.navigate('DocumentView', { 
                document: { 
                  ...selectedDocument, 
                  is_locked: false, 
                  decryptedPath: tempPath,
                  unlock_until: unlockUntil.toISOString()
                }
              });
            }
          }
        ]
      );
      
    } catch (error) {
      console.error('Error unlocking temporary:', error);
      setUploading(false);
      Alert.alert('Error', 'Gagal membuka dokumen');
    }
  };

  const handleDeleteDocument = (document) => {
    Alert.alert(
      'Hapus Dokumen',
      `Anda yakin ingin menghapus "${document.file_name}"?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await FileManagerService.deleteFile(document.encrypted_path);
              await DatabaseService.deleteDocument(document.id);
              loadDocuments();
              Alert.alert('Sukses', 'Dokumen berhasil dihapus');
            } catch (error) {
              console.error('Error deleting document:', error);
              Alert.alert('Error', 'Gagal menghapus dokumen');
            }
          },
        },
      ]
    );
  };

  const getFileIcon = (fileType) => {
    if (fileType.includes('pdf')) {
      return { name: 'document-text', color: '#FF3B30' };
    } else if (fileType.includes('word') || fileType.includes('document')) {
      return { name: 'document', color: '#007AFF' };
    } else if (fileType.includes('sheet') || fileType.includes('excel')) {
      return { name: 'grid', color: '#34C759' };
    }
    return { name: 'document-outline', color: '#5856D6' };
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const renderDocumentItem = ({ item }) => {
    const isUnlocked = !item.is_locked;
    const icon = getFileIcon(item.file_type);
    
    return (
      <Pressable
        style={({ pressed }) => [
          styles.documentCard,
          pressed && styles.documentCardPressed,
        ]}
        onPress={() => handleDocumentPress(item)}
        onLongPress={() => handleDeleteDocument(item)}
      >
        <View style={styles.documentContent}>
          <View style={[styles.iconContainer, { backgroundColor: icon.color + '20' }]}>
            <Ionicons name={icon.name} size={32} color={icon.color} />
          </View>
          
          <View style={styles.documentInfo}>
            <Text style={styles.documentName} numberOfLines={1}>
              {item.file_name}
            </Text>
            
            <View style={styles.documentMeta}>
              <Text style={styles.metaText}>{formatFileSize(item.file_size)}</Text>
              <Text style={styles.metaDot}>•</Text>
              <Text style={styles.metaText}>{formatDate(item.created_at)}</Text>
            </View>
            
            {!item.is_locked && item.unlock_until && (
              <View style={styles.timerInfo}>
                <Ionicons name="time" size={14} color="#FF9500" />
                <Text style={styles.timerText}>Unlocked temporary</Text>
              </View>
            )}
          </View>
          
          <View style={styles.documentStatus}>
            {item.is_locked ? (
              <View style={styles.lockBadge}>
                <Ionicons name="lock-closed" size={20} color="#666" />
              </View>
            ) : (
              <View style={styles.unlockBadge}>
                <Ionicons name="lock-open" size={20} color="#34C759" />
              </View>
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  const renderUnlockModal = () => (
    <Modal
      visible={showUnlockModal}
      transparent
      animationType="fade"
      onRequestClose={() => setShowUnlockModal(false)}
    >
      <Pressable 
        style={styles.modalOverlay}
        onPress={() => setShowUnlockModal(false)}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Buka Dokumen</Text>
          <Text style={styles.modalSubtitle}>
            Pilih durasi untuk membuka dokumen
          </Text>

          <Pressable
            style={styles.unlockOption}
            onPress={() => handleUnlockTemporary(5)}
          >
            <Ionicons name="time-outline" size={24} color="#5856D6" />
            <Text style={styles.unlockOptionText}>5 Menit</Text>
          </Pressable>

          <Pressable
            style={styles.unlockOption}
            onPress={() => handleUnlockTemporary(30)}
          >
            <Ionicons name="time-outline" size={24} color="#5856D6" />
            <Text style={styles.unlockOptionText}>30 Menit</Text>
          </Pressable>

          <Pressable
            style={styles.unlockOption}
            onPress={() => handleUnlockTemporary(60)}
          >
            <Ionicons name="time-outline" size={24} color="#5856D6" />
            <Text style={styles.unlockOptionText}>1 Jam</Text>
          </Pressable>

          <Pressable
            style={[styles.unlockOption, styles.unlockOptionPermanent]}
            onPress={handleUnlockPermanent}
          >
            <Ionicons name="lock-open-outline" size={24} color="#34C759" />
            <Text style={styles.unlockOptionText}>Buka Permanen</Text>
          </Pressable>

          <Pressable
            style={styles.modalCancelButton}
            onPress={() => setShowUnlockModal(false)}
          >
            <Text style={styles.modalCancelText}>Batal</Text>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );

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
      {/* Header Stats */}
      <View style={styles.header}>
        <View style={styles.statItem}>
          <Ionicons name="folder" size={20} color="#5856D6" />
          <Text style={styles.statText}>{documents.length} dokumen</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="lock-closed" size={20} color="#666" />
          <Text style={styles.statText}>
            {documents.filter(d => d.is_locked).length} terkunci
          </Text>
        </View>
      </View>

      {/* Document List */}
      {documents.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="folder-open-outline" size={80} color="#ccc" />
          <Text style={styles.emptyTitle}>Belum Ada Dokumen</Text>
          <Text style={styles.emptyText}>
            Tambah dokumen pertama Anda ke vault dengan menekan tombol + di bawah
          </Text>
          <Text style={styles.emptyInfo}>
            Support: PDF, Word, Excel
          </Text>
        </View>
      ) : (
        <FlatList
          data={documents}
          renderItem={renderDocumentItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Add Button */}
      <Pressable
        style={styles.addButton}
        onPress={handlePickDocument}
        disabled={uploading}
      >
        {uploading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Ionicons name="add" size={32} color="#fff" />
        )}
      </Pressable>

      {/* Unlock Modal */}
      {renderUnlockModal()}

      {/* Uploading Overlay */}
      {uploading && (
        <View style={styles.uploadOverlay}>
          <View style={styles.uploadCard}>
            <ActivityIndicator size="large" color="#5856D6" />
            <Text style={styles.uploadText}>Memproses dokumen...</Text>
          </View>
        </View>
      )}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  listContent: {
    padding: 16,
  },
  documentCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  documentCardPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  documentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  documentInfo: {
    flex: 1,
  },
  documentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  documentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  metaText: {
    fontSize: 13,
    color: '#999',
  },
  metaDot: {
    marginHorizontal: 6,
    fontSize: 13,
    color: '#999',
  },
  timerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timerText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#FF9500',
    fontWeight: '500',
  },
  documentStatus: {
    marginLeft: 8,
  },
  lockBadge: {
    padding: 8,
  },
  unlockBadge: {
    padding: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyInfo: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  addButton: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#5856D6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '80%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center',
  },
  unlockOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    marginBottom: 12,
  },
  unlockOptionPermanent: {
    backgroundColor: '#F0FFF4',
  },
  unlockOptionText: {
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  modalCancelButton: {
    marginTop: 8,
    padding: 16,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#FF3B30',
    fontWeight: '600',
  },
  uploadOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  uploadText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
});

export default DocumentListScreen;