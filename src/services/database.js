import * as SQLite from 'expo-sqlite';

class DatabaseService {
  constructor() {
    this.db = null;
  }

  // Initialize database
  async initDatabase() {
    try {
      this.db = await SQLite.openDatabaseAsync('pocketvault.db');
      await this.createTables();
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  // Create all tables
  async createTables() {
    try {
      // Table untuk PIN
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS settings (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          key TEXT UNIQUE NOT NULL,
          value TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Table untuk Accounts
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS accounts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          site_name TEXT NOT NULL,
          username TEXT NOT NULL,
          password TEXT NOT NULL,
          note TEXT,
          logo_url TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Table untuk Notes
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS notes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Table untuk Images
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS images (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          original_path TEXT NOT NULL,
          encrypted_path TEXT NOT NULL,
          file_name TEXT NOT NULL,
          thumbnail TEXT,
          is_locked INTEGER DEFAULT 1,
          unlock_until DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Table untuk Videos
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS videos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          original_path TEXT NOT NULL,
          encrypted_path TEXT NOT NULL,
          file_name TEXT NOT NULL,
          thumbnail TEXT,
          duration INTEGER,
          is_locked INTEGER DEFAULT 1,
          unlock_until DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Table untuk Documents
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS documents (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          original_path TEXT NOT NULL,
          encrypted_path TEXT NOT NULL,
          file_name TEXT NOT NULL,
          file_type TEXT NOT NULL,
          file_size INTEGER,
          is_locked INTEGER DEFAULT 1,
          unlock_until DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);

      console.log('All tables created successfully');
    } catch (error) {
      console.error('Error creating tables:', error);
      throw error;
    }
  }

  // ===== SETTINGS METHODS =====
  async saveSetting(key, value) {
    try {
      await this.db.runAsync(
        'INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
        [key, value]
      );
    } catch (error) {
      console.error('Error saving setting:', error);
      throw error;
    }
  }

  async getSetting(key) {
    try {
      const result = await this.db.getFirstAsync(
        'SELECT value FROM settings WHERE key = ?',
        [key]
      );
      return result ? result.value : null;
    } catch (error) {
      console.error('Error getting setting:', error);
      throw error;
    }
  }

  // ===== ACCOUNTS METHODS =====
  async createAccount(account) {
    try {
      const result = await this.db.runAsync(
        'INSERT INTO accounts (site_name, username, password, note, logo_url) VALUES (?, ?, ?, ?, ?)',
        [account.site_name, account.username, account.password, account.note || '', account.logo_url || '']
      );
      return result.lastInsertRowId;
    } catch (error) {
      console.error('Error creating account:', error);
      throw error;
    }
  }

  async getAccounts() {
    try {
      const accounts = await this.db.getAllAsync('SELECT * FROM accounts ORDER BY site_name ASC');
      return accounts;
    } catch (error) {
      console.error('Error getting accounts:', error);
      throw error;
    }
  }

  async getAccountById(id) {
    try {
      const account = await this.db.getFirstAsync('SELECT * FROM accounts WHERE id = ?', [id]);
      return account;
    } catch (error) {
      console.error('Error getting account:', error);
      throw error;
    }
  }

  async updateAccount(id, account) {
    try {
      await this.db.runAsync(
        'UPDATE accounts SET site_name = ?, username = ?, password = ?, note = ?, logo_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [account.site_name, account.username, account.password, account.note || '', account.logo_url || '', id]
      );
    } catch (error) {
      console.error('Error updating account:', error);
      throw error;
    }
  }

  async deleteAccount(id) {
    try {
      await this.db.runAsync('DELETE FROM accounts WHERE id = ?', [id]);
    } catch (error) {
      console.error('Error deleting account:', error);
      throw error;
    }
  }

  // ===== NOTES METHODS =====
  async createNote(note) {
    try {
      const result = await this.db.runAsync(
        'INSERT INTO notes (title, content) VALUES (?, ?)',
        [note.title, note.content]
      );
      return result.lastInsertRowId;
    } catch (error) {
      console.error('Error creating note:', error);
      throw error;
    }
  }

  async getNotes() {
    try {
      const notes = await this.db.getAllAsync('SELECT * FROM notes ORDER BY updated_at DESC');
      return notes;
    } catch (error) {
      console.error('Error getting notes:', error);
      throw error;
    }
  }

  async getNoteById(id) {
    try {
      const note = await this.db.getFirstAsync('SELECT * FROM notes WHERE id = ?', [id]);
      return note;
    } catch (error) {
      console.error('Error getting note:', error);
      throw error;
    }
  }

  async updateNote(id, note) {
    try {
      await this.db.runAsync(
        'UPDATE notes SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [note.title, note.content, id]
      );
    } catch (error) {
      console.error('Error updating note:', error);
      throw error;
    }
  }

  async deleteNote(id) {
    try {
      await this.db.runAsync('DELETE FROM notes WHERE id = ?', [id]);
    } catch (error) {
      console.error('Error deleting note:', error);
      throw error;
    }
  }

  // ===== IMAGES METHODS =====
  async createImage(image) {
    try {
      const result = await this.db.runAsync(
        'INSERT INTO images (original_path, encrypted_path, file_name, thumbnail) VALUES (?, ?, ?, ?)',
        [image.original_path, image.encrypted_path, image.file_name, image.thumbnail || '']
      );
      return result.lastInsertRowId;
    } catch (error) {
      console.error('Error creating image:', error);
      throw error;
    }
  }

  async getImages() {
    try {
      const images = await this.db.getAllAsync('SELECT * FROM images ORDER BY created_at DESC');
      return images;
    } catch (error) {
      console.error('Error getting images:', error);
      throw error;
    }
  }

  async updateImageLockStatus(id, isLocked, unlockUntil = null) {
    try {
      await this.db.runAsync(
        'UPDATE images SET is_locked = ?, unlock_until = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [isLocked ? 1 : 0, unlockUntil, id]
      );
    } catch (error) {
      console.error('Error updating image lock status:', error);
      throw error;
    }
  }

  async deleteImage(id) {
    try {
      await this.db.runAsync('DELETE FROM images WHERE id = ?', [id]);
    } catch (error) {
      console.error('Error deleting image:', error);
      throw error;
    }
  }

  // ===== VIDEOS METHODS =====
  async createVideo(video) {
    try {
      const result = await this.db.runAsync(
        'INSERT INTO videos (original_path, encrypted_path, file_name, thumbnail, duration) VALUES (?, ?, ?, ?, ?)',
        [video.original_path, video.encrypted_path, video.file_name, video.thumbnail || '', video.duration || 0]
      );
      return result.lastInsertRowId;
    } catch (error) {
      console.error('Error creating video:', error);
      throw error;
    }
  }

  async getVideos() {
    try {
      const videos = await this.db.getAllAsync('SELECT * FROM videos ORDER BY created_at DESC');
      return videos;
    } catch (error) {
      console.error('Error getting videos:', error);
      throw error;
    }
  }

  async updateVideoLockStatus(id, isLocked, unlockUntil = null) {
    try {
      await this.db.runAsync(
        'UPDATE videos SET is_locked = ?, unlock_until = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [isLocked ? 1 : 0, unlockUntil, id]
      );
    } catch (error) {
      console.error('Error updating video lock status:', error);
      throw error;
    }
  }

  async deleteVideo(id) {
    try {
      await this.db.runAsync('DELETE FROM videos WHERE id = ?', [id]);
    } catch (error) {
      console.error('Error deleting video:', error);
      throw error;
    }
  }

  // ===== DOCUMENTS METHODS =====
  async createDocument(document) {
    try {
      const result = await this.db.runAsync(
        'INSERT INTO documents (original_path, encrypted_path, file_name, file_type, file_size) VALUES (?, ?, ?, ?, ?)',
        [document.original_path, document.encrypted_path, document.file_name, document.file_type, document.file_size || 0]
      );
      return result.lastInsertRowId;
    } catch (error) {
      console.error('Error creating document:', error);
      throw error;
    }
  }

  async getDocuments() {
    try {
      const documents = await this.db.getAllAsync('SELECT * FROM documents ORDER BY created_at DESC');
      return documents;
    } catch (error) {
      console.error('Error getting documents:', error);
      throw error;
    }
  }

  async updateDocumentLockStatus(id, isLocked, unlockUntil = null) {
    try {
      await this.db.runAsync(
        'UPDATE documents SET is_locked = ?, unlock_until = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [isLocked ? 1 : 0, unlockUntil, id]
      );
    } catch (error) {
      console.error('Error updating document lock status:', error);
      throw error;
    }
  }

  async deleteDocument(id) {
    try {
      await this.db.runAsync('DELETE FROM documents WHERE id = ?', [id]);
    } catch (error) {
      console.error('Error deleting document:', error);
      throw error;
    }
  }

  // ===== UTILITY METHODS =====
  async resetDatabase() {
    try {
      await this.db.execAsync(`
        DROP TABLE IF EXISTS settings;
        DROP TABLE IF EXISTS accounts;
        DROP TABLE IF EXISTS notes;
        DROP TABLE IF EXISTS images;
        DROP TABLE IF EXISTS videos;
        DROP TABLE IF EXISTS documents;
      `);
      await this.createTables();
      console.log('Database reset successfully');
    } catch (error) {
      console.error('Error resetting database:', error);
      throw error;
    }
  }
}

export default new DatabaseService();