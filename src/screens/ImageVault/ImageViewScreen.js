import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
  Image,
  Dimensions,
  StatusBar,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import DatabaseService from '../../services/database';
import FileManagerService from '../../services/fileManager';

const { width, height } = Dimensions.get('window');

const ImageViewScreen = ({ route, navigation }) => {
  const { image } = route.params;
  
  const [imageUri, setImageUri] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [imageInfo, setImageInfo] = useState(null);

  useEffect(() => {
    loadImage();
    setupHeader();
    checkUnlockTimer();
  }, []);

  useEffect(() => {
  setupHeader();
}, [showControls, imageUri]);


  const setupHeader = () => {
    navigation.setOptions({
      headerShown: showControls,
      headerTransparent: true,
      headerTitle: '',
      headerLeft: () => (
        <Pressable onPress={() => navigation.goBack()} style={styles.headerButton}>
          <View style={styles.headerIconBg}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </View>
        </Pressable>
      ),
      headerRight: () => (
        <View style={styles.headerActions}>
          <Pressable
            onPress={handleShare}
            disabled={!imageUri}
            style={[
              styles.headerButton,
              !imageUri && { opacity: 0.4 },
            ]}
          >
            <View style={styles.headerIconBg}>
              <Ionicons name="share-outline" size={24} color="#fff" />
            </View>
          </Pressable>

          <Pressable
            onPress={handleExport}
            disabled={!imageUri}
            style={[
              styles.headerButton,
              !imageUri && { opacity: 0.4 },
            ]}
          >
            <View style={styles.headerIconBg}>
              <Ionicons name="download-outline" size={24} color="#fff" />
            </View>
          </Pressable>
        </View>
      ),
    });
  };


  const loadImage = async () => {
    try {
      setLoading(true);
      
      let uri;
      if (image.decryptedPath) {
        // Already decrypted (from temporary unlock)
        uri = image.decryptedPath;
      } else {
        // Need to decrypt
        uri = await FileManagerService.decryptImage(image.encrypted_path);
      }
      
      setImageUri(uri);
      
      // Get image info
      const info = await FileManagerService.getFileInfo?.(uri) || {};
      setImageInfo(info);
      
      setLoading(false);
    } catch (error) {
      console.error('Error loading image:', error);
      setLoading(false);
      Alert.alert('Error', 'Gagal memuat gambar', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    }
  };

  const checkUnlockTimer = () => {
    if (!image.is_locked && image.unlock_until) {
      const unlockDate = new Date(image.unlock_until);
      const now = new Date();
      const remaining = unlockDate - now;
      
      if (remaining > 0) {
        // Set timer to show warning before re-lock
        const warningTime = remaining - (60 * 1000); // 1 minute before
        
        if (warningTime > 0) {
          setTimeout(() => {
            Alert.alert(
              'Peringatan',
              'Gambar akan terkunci kembali dalam 1 menit',
              [{ text: 'OK' }]
            );
          }, warningTime);
        }
        
        // Set timer to re-lock
        setTimeout(async () => {
          await handleRelock();
          Alert.alert(
            'Gambar Terkunci',
            'Waktu unlock telah habis. Gambar telah terkunci kembali.',
            [{ text: 'OK', onPress: () => navigation.goBack('ImageList') }]
          );
        }, remaining);
      }
    }
  };

  const handleRelock = async () => {
    try {
      // Re-lock in database
      await DatabaseService.updateImageLockStatus(image.id, true, null);
      
      // Delete temp file
      if (imageUri) {
        await FileManagerService.deleteFile(imageUri);
      }
    } catch (error) {
      console.error('Error re-locking image:', error);
    }
  };

  const handleToggleControls = () => {
    setShowControls(!showControls);
    navigation.setOptions({
      headerShown: !showControls,
    });
  };

  const handleShare = async () => {
    try {
      if (!imageUri) {
        Alert.alert('Error', 'Gambar belum siap untuk dibagikan');
        return;
      }
      
      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('Error', 'Sharing tidak tersedia di perangkat ini');
        return;
      }
      
      // Share the decrypted image
      await Sharing.shareAsync(imageUri, {
        mimeType: 'image/jpeg',
        dialogTitle: 'Bagikan Gambar',
        UTI: 'public.jpeg',
      });
      
    } catch (error) {
      console.error('Error sharing:', error);
      Alert.alert('Error', 'Gagal membagikan gambar');
    }
  };

  const handleExport = async () => {
    try {
      if (!imageUri) return;
      
      Alert.alert(
        'Export Gambar',
        'Gambar akan di-export ke galeri perangkat. Lanjutkan?',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Export',
            onPress: async () => {
              try {
                // Request permissions
                const { status } = await MediaLibrary.requestPermissionsAsync();
                
                if (status !== 'granted') {
                  Alert.alert('Error', 'Permission denied');
                  return;
                }
                
                // Save to media library
                await MediaLibrary.saveToLibraryAsync(imageUri);
                
                Alert.alert('Sukses', 'Gambar berhasil di-export ke galeri');
              } catch (error) {
                console.error('Error exporting:', error);
                Alert.alert('Error', 'Gagal export gambar');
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
      'Kunci gambar ini kembali?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Kunci',
          style: 'destructive',
          onPress: async () => {
            await handleRelock();
            Alert.alert('Sukses', 'Gambar telah terkunci kembali', [
              { text: 'OK', onPress: () => navigation.goBack('ImageList') }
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

  const getRemainingTime = () => {
    if (!image.unlock_until) return null;
    
    const unlockDate = new Date(image.unlock_until);
    const now = new Date();
    const remaining = unlockDate - now;
    
    if (remaining <= 0) return 'Expired';
    
    const minutes = Math.floor(remaining / (1000 * 60));
    const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
    
    return `${minutes}m ${seconds}s`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF9500" />
        <Text style={styles.loadingText}>Memuat gambar...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar hidden={!showControls} />
      
      {/* Image */}
      <Pressable 
        style={styles.imageContainer}
        onPress={handleToggleControls}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            resizeMode="contain"
          />
        ) : (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle-outline" size={64} color="#FF3B30" />
            <Text style={styles.errorText}>Gagal memuat gambar</Text>
          </View>
        )}
      </Pressable>

      {/* Bottom Controls */}
      {showControls && (
        <View style={styles.bottomControls}>
          {/* Image Info */}
          <View style={styles.infoContainer}>
            <View style={styles.infoRow}>
              <Ionicons name="document-outline" size={16} color="#999" />
              <Text style={styles.infoText}>{image.file_name}</Text>
            </View>
            
            <View style={styles.infoRow}>
              <Ionicons name="calendar-outline" size={16} color="#999" />
              <Text style={styles.infoText}>
                {formatDate(image.created_at)}
              </Text>
            </View>
            
            {!image.is_locked && image.unlock_until && (
              <View style={styles.infoRow}>
                <Ionicons name="time-outline" size={16} color="#FF9500" />
                <Text style={[styles.infoText, styles.timerText]}>
                  Terkunci dalam: {getRemainingTime()}
                </Text>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            {!image.is_locked && (
              <Pressable style={styles.actionButton} onPress={handleLockAgain}>
                <Ionicons name="lock-closed-outline" size={24} color="#FF3B30" />
                <Text style={[styles.actionButtonText, styles.lockButtonText]}>
                  Kunci Lagi
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#fff',
  },
  headerButton: {
    padding: 8,
    marginHorizontal: 4,
  },
  headerIconBg: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 8,
  },
  headerActions: {
    flexDirection: 'row',
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: width,
    height: height * 0.8,
  },
  errorContainer: {
    alignItems: 'center',
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: '#fff',
  },
  bottomControls: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 20,
  },
  infoContainer: {
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#fff',
  },
  timerText: {
    color: '#FF9500',
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  actionButton: {
    alignItems: 'center',
    padding: 12,
  },
  actionButtonText: {
    marginTop: 4,
    fontSize: 12,
    color: '#fff',
  },
  lockButtonText: {
    color: '#FF3B30',
  },
});

export default ImageViewScreen;