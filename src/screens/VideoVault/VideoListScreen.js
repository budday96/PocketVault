import React, { useState, useCallback } from 'react';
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

const VideoListScreen = ({ navigation }) => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [showUnlockModal, setShowUnlockModal] = useState(false);

  // ======================================================
  // LOAD + NORMALIZE VIDEO (AUTO RELOCK)
  // ======================================================
  const loadVideos = async () => {
    try {
      setLoading(true);
      const data = await DatabaseService.getVideos();
      setVideos(data);
    } catch (e) {
      Alert.alert('Error', 'Gagal memuat video');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadVideos();
    }, [])
  );

  // ======================================================
  // TAP VIDEO
  // ======================================================
  const handleVideoPress = (video) => {
    setSelectedVideo(video);
    if (video.is_locked) {
      setShowUnlockModal(true);
    } else {
      navigation.navigate('VideoPlayer', { video });
    }
  };

  // ======================================================
  // UNLOCK PERMANEN
  // ======================================================
  const unlockPermanent = async () => {
    try {
      setProcessing(true);
      setShowUnlockModal(false);

      const tempPath = await FileManagerService.decryptVideo(
        selectedVideo.encrypted_path
      );

      await DatabaseService.updateVideoLockStatus(
        selectedVideo.id,
        false,
        null
      );

      await loadVideos();

      navigation.navigate('VideoPlayer', {
        video: {
          ...selectedVideo,
          is_locked: false,
          unlock_until: null,
          decryptedPath: tempPath,
        },
      });
    } catch {
      Alert.alert('Error', 'Gagal membuka video');
    } finally {
      setProcessing(false);
    }
  };

  // ======================================================
  // DELETE VIDEO
  // ======================================================
  const deleteVideo = (video) => {
    Alert.alert('Hapus Video', 'Yakin ingin menghapus video ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await FileManagerService.deleteFile(video.encrypted_path);
          await DatabaseService.deleteVideo(video.id);
          loadVideos();
        },
      },
    ]);
  };

  // ======================================================
// ADD VIDEO (FAB)
// ======================================================
const addVideo = async () => {
  try {
    const videoAsset = await FileManagerService.pickVideo();
    if (!videoAsset) return;

    setProcessing(true);

    // Encrypt & save
    const saved = await FileManagerService.encryptAndSaveVideo(videoAsset.uri);

    // Insert to DB
    await DatabaseService.createVideo({
      original_path: videoAsset.uri,
      encrypted_path: saved.encryptedPath,
      file_name: videoAsset.fileName || `Video_${Date.now()}`,
      thumbnail: '', // optional
      duration: videoAsset.duration || 0,
    });

    await loadVideos();

    // ===============================
    // ALERT NOTIF VIDEO DIAMANKAN
    // ===============================
    Alert.alert(
      'Video Diamankan',
      'Video berhasil disimpan di PocketVault.\n\nPocketVault tidak memiliki akses langsung ke file asli di galeri.\nSilakan hapus file asli secara manual melalui Galeri Anda.',
      [{ text: 'Mengerti' }]
    );
  } catch (error) {
    console.error(error);
    Alert.alert('Error', 'Gagal menambahkan video');
  } finally {
    setProcessing(false);
  }
};


  // ======================================================
  // RENDER ITEM
  // ======================================================
  const renderItem = ({ item }) => {
    const unlocked = !item.is_locked;

    return (
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() => handleVideoPress(item)}
        onLongPress={() => deleteVideo(item)}
      >
        <View style={styles.cardContent}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: unlocked ? '#FFE5E5' : '#F0F0F0' },
            ]}
          >
            <Ionicons
              name={unlocked ? 'videocam' : 'lock-closed'}
              size={28}
              color={unlocked ? '#FF3B30' : '#999'}
            />
          </View>

          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>
              {item.file_name}
            </Text>
          </View>

          <Ionicons
            name={unlocked ? 'lock-open' : 'lock-closed'}
            size={20}
            color={unlocked ? '#34C759' : '#666'}
          />
        </View>
      </Pressable>
    );
  };

  // ======================================================
  // UNLOCK MODAL
  // ======================================================
  const renderUnlockModal = () => (
    <Modal visible={showUnlockModal} transparent animationType="fade">
      <Pressable
        style={styles.modalOverlay}
        onPress={() => setShowUnlockModal(false)}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Buka Video</Text>

          <Pressable
            style={[styles.unlockOption, styles.permanent]}
            onPress={unlockPermanent}
          >
            <Ionicons name="lock-open-outline" size={22} color="#34C759" />
            <Text style={styles.unlockText}>Buka Permanen</Text>
          </Pressable>

          <Pressable onPress={() => setShowUnlockModal(false)}>
            <Text style={styles.cancel}>Batal</Text>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );

  // ======================================================
  // UI
  // ======================================================
  if (loading || processing) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#FF3B30" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
    <View style={styles.header}>
      <View style={styles.statItem}>
        <Ionicons name="videocam" size={20} color="#FF3B30" />
        <Text style={styles.statText}>{videos.length} video</Text>
      </View>
      <View style={styles.statItem}>
        <Ionicons name="lock-closed" size={20} color="#666" />
        <Text style={styles.statText}>
          {videos.filter(v => v.is_locked).length} terkunci
        </Text>
      </View>
    </View>
    {/* Video List */}
    {videos.length === 0 ? (
      <View style={styles.emptyContainer}>
        <Ionicons name="videocam-outline" size={80} color="#ccc" />
        <Text style={styles.emptyTitle}>Belum Ada Video</Text>
        <Text style={styles.emptyText}>
          Tambah video pertama Anda ke vault dengan menekan tombol + di bawah
        </Text>
        <Text style={styles.emptyInfo}>
          Support: MP4, MOV, AVI
        </Text>
      </View>
    ) : (
      <FlatList
        data={videos}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    )}
      {renderUnlockModal()}

      {/* FAB */}
      <Pressable style={styles.fab} onPress={addVideo}>
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>
    </SafeAreaView>
  );
};

export default VideoListScreen;

// ======================================================
// STYLES
// ======================================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  list: { padding: 16 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    marginBottom: 10,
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

  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    elevation: 3,
  },
  cardPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  cardContent: {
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
  info: { flex: 1 },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 16,
    width: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  unlockOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#f5f5f5',
    marginBottom: 10,
  },
  permanent: {
    backgroundColor: '#F0FFF4',
  },
  unlockText: {
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  cancel: {
    textAlign: 'center',
    marginTop: 12,
    color: '#FF3B30',
    fontWeight: '600',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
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

});
