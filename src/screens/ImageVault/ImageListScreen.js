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

const ImageListScreen = ({ navigation }) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showUnlockModal, setShowUnlockModal] = useState(false);

  useFocusEffect(
    useCallback(() => {
      requestPermissions();
      loadImages();
      checkUnlockedImages();
    }, [])
  );

  const requestPermissions = async () => {
    const permissions = await FileManagerService.requestPermissions();
    if (!permissions.media) {
      Alert.alert('Permission Required', 'Aplikasi membutuhkan akses galeri');
    }
  };

  const loadImages = async () => {
    try {
      setLoading(true);
      const data = await DatabaseService.getImages();
      setImages(data);
      setLoading(false);
    } catch (error) {
      setLoading(false);
      Alert.alert('Error', 'Gagal memuat gambar');
    }
  };

  const checkUnlockedImages = async () => {
    try {
      const data = await DatabaseService.getImages();
      const now = new Date();

      for (const image of data) {
        if (!image.is_locked && image.unlock_until) {
          const unlockDate = new Date(image.unlock_until);
          if (now > unlockDate) {
            await DatabaseService.updateImageLockStatus(image.id, true, null);
            await FileManagerService.deleteFile(
              image.encrypted_path.replace('.enc', '_temp.jpg')
            );
          }
        }
      }
      loadImages();
    } catch (error) {}
  };

  const handlePickImages = async () => {
    try {
      setUploading(true);
      const result = await FileManagerService.pickImage();

      if (result && result.length > 0) {
        for (const asset of result) {
          await processAndEncryptImage(
            asset.uri,
            asset.fileName || `image_${Date.now()}.jpg`
          );
        }

        loadImages();

        Alert.alert(
          'Gambar Diamankan',
          'Gambar berhasil disimpan di PocketVault.\n\nPocketVault tidak memiliki akses langsung ke file asli di galeri.\nSilakan hapus file asli secara manual melalui Galeri Anda.',
          [{ text: 'Mengerti' }]
        );
      }
      setUploading(false);
    } catch (error) {
      setUploading(false);
      Alert.alert('Error', 'Gagal menambahkan gambar');
    }
  };

  const processAndEncryptImage = async (uri, fileName) => {
    const encryptedData = await FileManagerService.encryptAndSaveImage(uri);
    await DatabaseService.createImage({
      original_path: uri,
      encrypted_path: encryptedData.encryptedPath,
      file_name: fileName,
      thumbnail: encryptedData.thumbnail,
    });
    await FileManagerService.deleteOriginalFile(uri);
  };

  const handleImagePress = (image) => {
    setSelectedImage(image);
    if (image.is_locked) {
      setShowUnlockModal(true);
    } else {
      navigation.navigate('ImageView', { image });
    }
  };

  const handleUnlockPermanent = async () => {
    try {
      setShowUnlockModal(false);
      setUploading(true);

      const tempPath = await FileManagerService.decryptImage(
        selectedImage.encrypted_path
      );

      await DatabaseService.updateImageLockStatus(
        selectedImage.id,
        false,
        null
      );

      setUploading(false);
      loadImages();

      navigation.navigate('ImageView', {
        image: { ...selectedImage, is_locked: false, decryptedPath: tempPath },
      });
    } catch (error) {
      setUploading(false);
      Alert.alert('Error', 'Gagal membuka gambar');
    }
  };

  const handleUnlockTemporary = async (minutes) => {
    try {
      setShowUnlockModal(false);
      setUploading(true);

      const result = await FileManagerService.unlockImageTemporary(
        selectedImage.encrypted_path,
        minutes
      );

      await DatabaseService.updateImageLockStatus(
        selectedImage.id,
        false,
        result.unlockUntil.toISOString()
      );

      setUploading(false);
      loadImages();

      Alert.alert(
        'Gambar Terbuka',
        `Gambar akan terkunci kembali dalam ${minutes} menit`,
        [
          {
            text: 'OK',
            onPress: () =>
              navigation.navigate('ImageView', {
                image: {
                  ...selectedImage,
                  is_locked: false,
                  decryptedPath: result.tempPath,
                  unlock_until: result.unlockUntil.toISOString(),
                },
              }),
          },
        ]
      );
    } catch (error) {
      setUploading(false);
      Alert.alert('Error', 'Gagal membuka gambar');
    }
  };

  const handleDeleteImage = (image) => {
    Alert.alert('Hapus Gambar', 'Yakin ingin menghapus gambar ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await FileManagerService.deleteFile(image.encrypted_path);
          await DatabaseService.deleteImage(image.id);
          loadImages();
        },
      },
    ]);
  };

  const renderImageItem = ({ item }) => {
    const isUnlocked = !item.is_locked;

    return (
      <Pressable
        style={({ pressed }) => [
          styles.card,
          pressed && styles.cardPressed,
        ]}
        onPress={() => handleImagePress(item)}
        onLongPress={() => handleDeleteImage(item)}
      >
        <View style={styles.cardContent}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: isUnlocked ? '#FFF4E5' : '#F0F0F0' },
            ]}
          >
            <Ionicons
              name={isUnlocked ? 'image' : 'lock-closed'}
              size={28}
              color={isUnlocked ? '#FF9500' : '#999'}
            />
          </View>

          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>
              {item.file_name}
            </Text>

            {!item.is_locked && item.unlock_until && (
              <View style={styles.timer}>
                <Ionicons name="time" size={14} color="#FF9500" />
                <Text style={styles.timerText}>Unlocked sementara</Text>
              </View>
            )}
          </View>

          <Ionicons
            name={isUnlocked ? 'lock-open' : 'lock-closed'}
            size={20}
            color={isUnlocked ? '#34C759' : '#666'}
          />
        </View>
      </Pressable>
    );
  };

  const renderUnlockModal = () => (
    <Modal visible={showUnlockModal} transparent animationType="fade">
      <Pressable
        style={styles.modalOverlay}
        onPress={() => setShowUnlockModal(false)}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Buka Gambar</Text>

          {[5, 30, 60].map((m) => (
            <Pressable
              key={m}
              style={styles.unlockOption}
              onPress={() => handleUnlockTemporary(m)}
            >
              <Ionicons name="time-outline" size={22} color="#FF9500" />
              <Text style={styles.unlockText}>{m} Menit</Text>
            </Pressable>
          ))}

          <Pressable
            style={[styles.unlockOption, styles.permanent]}
            onPress={handleUnlockPermanent}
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

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#FF9500" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* ================= Header Stats ================= */}
      <View style={styles.header}>
        <View style={styles.statItem}>
          <Ionicons name="image" size={20} color="#FF9500" />
          <Text style={styles.statText}>{images.length} gambar</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="lock-closed" size={20} color="#666" />
          <Text style={styles.statText}>
            {images.filter((img) => img.is_locked).length} terkunci
          </Text>
        </View>
      </View>

      {/* ================= Image List / Empty State ================= */}
      {images.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="image-outline" size={80} color="#ccc" />
          <Text style={styles.emptyTitle}>Belum Ada Gambar</Text>
          <Text style={styles.emptyText}>
            Tambah gambar pertama Anda ke vault dengan menekan tombol + di bawah
          </Text>
          <Text style={styles.emptyInfo}>Support: JPG, PNG, HEIC</Text>
        </View>
      ) : (
        <FlatList
          data={images}
          renderItem={renderImageItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
        />
      )}

      <Pressable style={styles.addButton} onPress={handlePickImages}>
        {uploading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Ionicons name="add" size={32} color="#fff" />
        )}
      </Pressable>

      {renderUnlockModal()}
    </SafeAreaView>
  );
};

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
  },
  statItem: { flexDirection: 'row', alignItems: 'center' },
  statText: { marginLeft: 8, fontSize: 14, color: '#666', fontWeight: '500' },

  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    elevation: 3,
  },
  cardPressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
  cardContent: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: '600', color: '#333' },
  timer: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  timerText: { marginLeft: 4, fontSize: 12, color: '#FF9500' },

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
  emptyText: { fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 8 },
  emptyInfo: { fontSize: 14, color: '#999', textAlign: 'center' },

  addButton: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FF9500',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: { backgroundColor: '#fff', padding: 24, borderRadius: 16, width: '80%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  unlockOption: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 10, backgroundColor: '#f5f5f5', marginBottom: 10 },
  permanent: { backgroundColor: '#F0FFF4' },
  unlockText: { marginLeft: 12, fontSize: 16, fontWeight: '600' },
  cancel: { textAlign: 'center', marginTop: 12, color: '#FF3B30', fontWeight: '600' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});

export default ImageListScreen;
