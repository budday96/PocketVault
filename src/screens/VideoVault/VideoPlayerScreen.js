import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  ActivityIndicator,
  StatusBar,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Video } from 'expo-av';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import DatabaseService from '../../services/database';
import FileManagerService from '../../services/fileManager';

const { width, height } = Dimensions.get('window');

export default function VideoPlayerScreen({ route, navigation }) {
  const { video } = route.params;

  const videoRef = useRef(null);
  const [videoUri, setVideoUri] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLocked, setIsLocked] = useState(video.is_locked);

  // ===============================
  // INIT VIDEO
  // ===============================
  useEffect(() => {
    initVideo();
    setupHeader();
    return () => {
      if (videoRef.current) videoRef.current.unloadAsync();
    };
  }, []);

  useEffect(() => {
    setupHeader();
  }, [showControls, videoUri]);

  const initVideo = async () => {
    try {
      setLoading(true);
      const uri = video.decryptedPath || video.original_path || null;
      if (!uri) throw new Error('Video path invalid');
      setVideoUri(uri);
      setLoading(false);
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Gagal memuat video', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    }
  };

  // ===============================
  // HEADER
  // ===============================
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
            disabled={!videoUri}
            style={[styles.headerButton, !videoUri && { opacity: 0.4 }]}
          >
            <View style={styles.headerIconBg}>
              <Ionicons name="share-outline" size={24} color="#fff" />
            </View>
          </Pressable>

          <Pressable
            onPress={handleExport}
            disabled={!videoUri}
            style={[styles.headerButton, !videoUri && { opacity: 0.4 }]}
          >
            <View style={styles.headerIconBg}>
              <Ionicons name="download-outline" size={24} color="#fff" />
            </View>
          </Pressable>
        </View>
      ),
    });
  };

  // ===============================
  // PLAYER EVENTS
  // ===============================
  const onStatusUpdate = (status) => {
    if (!status.isLoaded) return;
    setIsPlaying(status.isPlaying);
  };

  const togglePlay = async () => {
    if (!videoRef.current) return;
    isPlaying ? await videoRef.current.pauseAsync() : await videoRef.current.playAsync();
  };

  // ===============================
  // LOCK VIDEO (Auto goBack)
  // ===============================
  const toggleLock = async () => {
    const newLockStatus = !isLocked;
    Alert.alert(
      newLockStatus ? 'Kunci Video' : 'Buka Kunci Video',
      `Apakah anda yakin ingin ${newLockStatus ? 'mengunci' : 'membuka kunci'} video ini?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Ya',
          onPress: async () => {
            try {
              await DatabaseService.updateVideoLockStatus(video.id, newLockStatus);
              setIsLocked(newLockStatus);

              Alert.alert(
                'Sukses',
                `Video berhasil ${newLockStatus ? 'dikunci' : 'dibuka'}`,
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      if (newLockStatus) navigation.goBack(); // Auto kembali ke VideoListScreen
                    },
                  },
                ]
              );
            } catch (e) {
              console.error(e);
              Alert.alert('Error', 'Gagal mengubah status kunci video');
            }
          },
        },
      ]
    );
  };

  // ===============================
  // SHARE & EXPORT
  // ===============================
  const handleShare = async () => {
    try {
      if (!videoUri) throw new Error('Video belum siap untuk dibagikan');
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) throw new Error('Sharing tidak tersedia di perangkat ini');
      await Sharing.shareAsync(videoUri, {
        mimeType: 'video/mp4',
        dialogTitle: 'Bagikan Video',
      });
    } catch (error) {
      console.error('Error sharing video:', error);
      Alert.alert('Error', error.message || 'Gagal membagikan video');
    }
  };

  const handleExport = async () => {
    try {
      if (!videoUri) return;
      Alert.alert('Export Video', 'Video akan di-export ke galeri perangkat. Lanjutkan?', [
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
              await MediaLibrary.saveToLibraryAsync(videoUri);
              Alert.alert(
                'Sukses',
                'Video berhasil diexport ke galeri.\nSilakan hapus file asli secara manual jika diperlukan.',
                [{ text: 'Mengerti' }]
              );
            } catch (error) {
              console.error('Error exporting video:', error);
              Alert.alert('Error', 'Gagal export video');
            }
          },
        },
      ]);
    } catch (error) {
      console.error('Error in handleExport:', error);
    }
  };

  // ===============================
  // UI
  // ===============================
  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#FF3B30" />
        <Text style={{ color: '#fff' }}>Memuat video...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar hidden={!showControls} />

      <Pressable
        style={styles.videoWrapper}
        onPress={() => setShowControls(!showControls)}
      >
        <Video
          ref={videoRef}
          source={{ uri: videoUri }}
          style={styles.video}
          resizeMode="contain"
          useNativeControls
          onPlaybackStatusUpdate={onStatusUpdate}
        />
      </Pressable>

      {showControls && (
        <View style={styles.bottom}>
          <Text style={styles.filename}>{video.file_name}</Text>

          <View style={styles.controls}>
            <Pressable onPress={togglePlay} style={{ marginRight: 20 }}>
              <Ionicons
                name={isPlaying ? 'pause-circle' : 'play-circle'}
                size={50}
                color="#FF3B30"
              />
            </Pressable>
            <Pressable onPress={toggleLock} style={{ alignItems: 'center' }}>
              <Ionicons
                name={isLocked ? 'lock-closed' : 'lock-open'}
                size={50}
                color={isLocked ? '#FF3B30' : '#34C759'}
              />
              <Text style={{ marginTop: 4, color: isLocked ? '#FF3B30' : '#34C759', fontWeight: '600' }}>
                {isLocked ? 'Terkunci' : 'Terbuka'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  videoWrapper: { flex: 1 },
  video: { width, height: height * 0.7 },
  bottom: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  filename: { color: '#fff', fontSize: 16, marginBottom: 6 },
  controls: { flexDirection: 'row', alignItems: 'center' },
  headerButton: { padding: 8, marginHorizontal: 4 },
  headerIconBg: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 8,
  },
  headerActions: { flexDirection: 'row' },
});
