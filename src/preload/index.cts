import { contextBridge, ipcRenderer } from "electron";
import type { DeskPilotApi } from "../shared/deskPilotApi.js" with { "resolution-mode": "import" };

const deskPilot: DeskPilotApi = {
  googleConnection: () => ipcRenderer.invoke("services:google-status"),
  connectGoogle: (input) => ipcRenderer.invoke("services:google-connect", input),
  cancelGoogle: () => ipcRenderer.invoke("services:google-cancel"),
  disconnectGoogle: () => ipcRenderer.invoke("services:google-disconnect"),
  listServices: () => ipcRenderer.invoke("services:list"),
  updateBookingService: (config) => ipcRenderer.invoke("services:update-booking", config),
  runBookingService: () => ipcRenderer.invoke("services:run-booking"),
  version: "1.1.0",
  updateStatus: () => ipcRenderer.invoke("updates:status"),
  openAvailableUpdate: () => ipcRenderer.invoke("updates:open"),
  onUpdateStatusChanged: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, status: Parameters<typeof callback>[0]) => callback(status);

    ipcRenderer.on("updates:changed", listener);
    return () => ipcRenderer.removeListener("updates:changed", listener);
  },
  bridgeStatus: () => ipcRenderer.invoke("bridge:status"),
  extensionInstallInfo: () => ipcRenderer.invoke("extension:install-info"),
  storageInfo: () => ipcRenderer.invoke("storage:info"),
  displaySettings: () => ipcRenderer.invoke("display:settings"),
  updateDisplayPreferences: (preferences) => ipcRenderer.invoke("display:update-preferences", preferences),
  createStorageBackup: () => ipcRenderer.invoke("storage:create-backup"),
  restoreStorageBackup: (fileName) => ipcRenderer.invoke("storage:restore-backup", fileName),
  restoreRollingStorageBackup: () => ipcRenderer.invoke("storage:restore-rolling-backup"),
  exportStorageBackup: (fileName) => ipcRenderer.invoke("storage:export-backup", fileName),
  importStorageBackup: () => ipcRenderer.invoke("storage:import-backup"),
  listCategories: () => ipcRenderer.invoke("categories:list"),
  getActiveCategory: () => ipcRenderer.invoke("categories:active"),
  setActiveCategory: (id) => ipcRenderer.invoke("categories:set-active", id),
  createCategory: (input) => ipcRenderer.invoke("categories:create", input),
  updateCategory: (id, input) => ipcRenderer.invoke("categories:update", id, input),
  moveCategory: (id, targetPosition) => ipcRenderer.invoke("categories:move", id, targetPosition),
  deleteCategory: (id) => ipcRenderer.invoke("categories:delete", id),
  listDeletedCategories: () => ipcRenderer.invoke("categories:deleted"),
  restoreCategory: (id) => ipcRenderer.invoke("categories:restore", id),
  listTabs: (categoryId) => ipcRenderer.invoke("tabs:list", categoryId),
  addTab: (input) => ipcRenderer.invoke("tabs:add", input),
  archiveTab: (id) => ipcRenderer.invoke("tabs:archive", id),
  deleteTab: (id) => ipcRenderer.invoke("tabs:delete", id),
  deleteArchivedTabPermanently: (id) => ipcRenderer.invoke("tabs:delete-archived-permanently", id),
  deleteAllArchivedTabsPermanently: () => ipcRenderer.invoke("tabs:delete-all-archived-permanently"),
  moveTab: (id, input) => ipcRenderer.invoke("tabs:move", id, input),
  openTab: (id) => ipcRenderer.invoke("tabs:open", id),
  listDeletedTabs: (categoryId) => ipcRenderer.invoke("tabs:deleted", categoryId),
  listArchivedTabs: (categoryId) => ipcRenderer.invoke("tabs:archived", categoryId),
  listAllArchivedTabs: () => ipcRenderer.invoke("tabs:all-archived"),
  restoreTab: (id) => ipcRenderer.invoke("tabs:restore", id),
  unarchiveTab: (id) => ipcRenderer.invoke("tabs:unarchive", id),
  openCategory: (categoryId) => ipcRenderer.invoke("categories:open", categoryId),
  onSessionsChanged: (callback) => {
    const listener = () => callback();

    ipcRenderer.on("sessions:changed", listener);
    return () => ipcRenderer.removeListener("sessions:changed", listener);
  }
};

contextBridge.exposeInMainWorld("deskPilot", deskPilot);
