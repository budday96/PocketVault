import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as MediaLibrary from 'expo-media-library';
import EncryptionService from './encryption';

class FileManagerService {
  constructor() {
    this.vaultDir = `${FileSystem.documentDirectory}vault/`;
    this.imagesDir = `${this.vaultDir}images/`;
    this.videosDir = `${this.vaultDir}videos/`;
    this.documentsDir = `${this.vaultDir}documents/`;
    this.tempDir = `${this.vaultDir}temp/`;
  }

  // Initialize vault directories
  async initializeDirectories() {
    try {
      const dirs = [
        this.vaultDir,
        this.imagesDir,
        this.videosDir,
        this.documentsDir,
        this.tempDir,
      ];

      for (const dir of dirs) {
        const dirInfo = await FileSystem.getInfoAsync(dir);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
        }
      }

      console.log('Vault directories initialized');
    } catch (error) {
      console.error('Error initializing directories:', error);
      throw error;
    }
  }

  // Request permissions
  async requestPermissions() {
    try {
      const { status: imageStatus } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      const { status: cameraStatus } =
        await ImagePicker.requestCameraPermissionsAsync();
      const { status: mediaStatus } = await MediaLibrary.requestPermissionsAsync();

      return {
        image: imageStatus === 'granted',
        camera: cameraStatus === 'granted',
        media: mediaStatus === 'granted',
      };
    } catch (error) {
      console.error('Error requesting permissions:', error);
      return { image: false, camera: false, media: false };
    }
  }

  // ===== IMAGE METHODS =====
  async pickImage() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (!result.canceled) return result.assets;
      return null;
    } catch (error) {
      console.error('Error picking image:', error);
      throw error;
    }
  }

  async encryptAndSaveImage(imageUri) {
    try {
      const base64 = await FileSystem.readAsStringAsync(imageUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const encrypted = await EncryptionService.encryptFile(base64);

      const fileName = `img_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}.enc`;
      const encryptedPath = `${this.imagesDir}${fileName}`;

      await FileSystem.writeAsStringAsync(encryptedPath, encrypted, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const thumbnailBase64 = await this.generateThumbnail(base64);
      const encryptedThumbnail = await EncryptionService.encryptFile(thumbnailBase64);

      return {
        encryptedPath,
        fileName,
        thumbnail: encryptedThumbnail,
        originalUri: imageUri,
      };
    } catch (error) {
      console.error('Error encrypting and saving image:', error);
      throw error;
    }
  }

  async decryptImage(encryptedPath) {
    try {
      const encrypted = await FileSystem.readAsStringAsync(encryptedPath, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const decrypted = await EncryptionService.decryptFile(encrypted);

      const tempFileName = `temp_${Date.now()}.jpg`;
      const tempPath = `${this.tempDir}${tempFileName}`;

      await FileSystem.writeAsStringAsync(tempPath, decrypted, {
        encoding: FileSystem.EncodingType.Base64,
      });

      return tempPath;
    } catch (error) {
      console.error('Error decrypting image:', error);
      throw error;
    }
  }

  async unlockImageTemporary(encryptedPath, minutes) {
    try {
      const tempPath = await this.decryptImage(encryptedPath);

      setTimeout(async () => {
        try {
          await FileSystem.deleteAsync(tempPath, { idempotent: true });
          console.log('Temporary file deleted after timeout');
        } catch (error) {
          console.error('Error deleting temporary file:', error);
        }
      }, minutes * 60 * 1000);

      return {
        tempPath,
        unlockUntil: new Date(Date.now() + minutes * 60 * 1000),
      };
    } catch (error) {
      console.error('Error unlocking image temporarily:', error);
      throw error;
    }
  }

  // ===== VIDEO METHODS =====
  async pickVideo() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsMultipleSelection: false,
        quality: 1,
      });

      if (!result.canceled) return result.assets[0];
      return null;
    } catch (error) {
      console.error('Error picking video:', error);
      throw error;
    }
  }

  async encryptAndSaveVideo(videoUri) {
    try {
      const base64 = await FileSystem.readAsStringAsync(videoUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const encrypted = await EncryptionService.encryptFile(base64);

      const fileName = `vid_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.enc`;
      const encryptedPath = `${this.videosDir}${fileName}`;

      await FileSystem.writeAsStringAsync(encryptedPath, encrypted, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      return { encryptedPath, fileName, originalUri: videoUri };
    } catch (error) {
      console.error('Error encrypting and saving video:', error);
      throw error;
    }
  }

  async decryptVideo(encryptedPath) {
    try {
      const encrypted = await FileSystem.readAsStringAsync(encryptedPath, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const decrypted = await EncryptionService.decryptFile(encrypted);

      const tempFileName = `temp_${Date.now()}.mp4`;
      const tempPath = `${this.tempDir}${tempFileName}`;

      await FileSystem.writeAsStringAsync(tempPath, decrypted, {
        encoding: FileSystem.EncodingType.Base64,
      });

      return tempPath;
    } catch (error) {
      console.error('Error decrypting video:', error);
      throw error;
    }
  }

  // ===== DOCUMENT METHODS =====
  async pickDocument() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ],
        copyToCacheDirectory: true,
      });

      if (!result.canceled) return result.assets[0];
      return null;
    } catch (error) {
      console.error('Error picking document:', error);
      throw error;
    }
  }

  async encryptAndSaveDocument(documentUri, fileName, fileType, fileSize) {
    try {
      const base64 = await FileSystem.readAsStringAsync(documentUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const encrypted = await EncryptionService.encryptFile(base64);

      const encFileName = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.enc`;
      const encryptedPath = `${this.documentsDir}${encFileName}`;

      await FileSystem.writeAsStringAsync(encryptedPath, encrypted, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      return {
        encryptedPath,
        fileName: encFileName,
        originalFileName: fileName,
        fileType,
        fileSize,
        originalUri: documentUri,
      };
    } catch (error) {
      console.error('Error encrypting and saving document:', error);
      throw error;
    }
  }

  async decryptDocument(encryptedPath, originalFileName) {
    try {
      const encrypted = await FileSystem.readAsStringAsync(encryptedPath, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const decrypted = await EncryptionService.decryptFile(encrypted);

      const tempPath = `${this.tempDir}${originalFileName}`;

      await FileSystem.writeAsStringAsync(tempPath, decrypted, {
        encoding: FileSystem.EncodingType.Base64,
      });

      return tempPath;
    } catch (error) {
      console.error('Error decrypting document:', error);
      throw error;
    }
  }

  // ===== UTILITY METHODS =====
  async generateThumbnail(base64Image) {
    return base64Image.substring(0, 5000); // ambil bagian kecil saja
  }

  async getFileInfo(uri) {
    try {
      const info = await FileSystem.getInfoAsync(uri);
      return { size: info.size, exists: info.exists, uri: info.uri };
    } catch (error) {
      console.error('Error getting file info:', error);
      return null;
    }
  }

  async deleteFile(filePath) {
    try {
      await FileSystem.deleteAsync(filePath, { idempotent: true });
    } catch (error) {
      console.error('Error deleting file:', error);
      throw error;
    }
  }

  async deleteOriginalFile(uri) {
    try {
      const info = await FileSystem.getInfoAsync(uri);
      if (info.exists) {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      }
    } catch (error) {
      console.error('Error deleting original file:', error);
    }
  }

  async clearTempDirectory() {
    try {
      const files = await FileSystem.readDirectoryAsync(this.tempDir);
      for (const file of files) {
        await FileSystem.deleteAsync(`${this.tempDir}${file}`, { idempotent: true });
      }
      console.log('Temp directory cleared');
    } catch (error) {
      console.error('Error clearing temp directory:', error);
    }
  }

  getFileIcon(fileType) {
    if (fileType.includes('pdf')) return 'file-pdf-o';
    if (fileType.includes('word') || fileType.includes('document')) return 'file-word-o';
    if (fileType.includes('excel') || fileType.includes('sheet')) return 'file-excel-o';
    return 'file-o';
  }
}

export default new FileManagerService();
