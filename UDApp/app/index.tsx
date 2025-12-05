import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from "firebase/auth";
import { addDoc, collection, getDocs } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";

interface Mahasiswa {
  id: string;
  nama: string;
  nim: string;
  jurusan: string;
  angkatan: number;
}

export default function App() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRegisterMode, setIsRegisterMode] = useState<boolean>(false);

  const [mahasiswa, setMahasiswa] = useState<Mahasiswa[]>([]);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [isAddMode, setIsAddMode] = useState<boolean>(false);

  const [inputNama, setInputNama] = useState("");
  const [inputNim, setInputNim] = useState("");
  const [inputJurusan, setInputJurusan] = useState("");
  const [inputAngkatan, setInputAngkatan] = useState("");

  const USER_STORAGE_KEY = "@user_session";

  useEffect(() => {
    const checkLoginStatus = async () => {
      try {
        const jsonValue = await AsyncStorage.getItem(USER_STORAGE_KEY);
        if (jsonValue != null) setUser(JSON.parse(jsonValue));
      } catch (e) {
        console.error("Gagal memuat sesi login", e);
      } finally {
        setLoading(false);
      }
    };
    checkLoginStatus();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        saveUserSession(currentUser);
      } else {
        setUser(null);
        removeUserSession();
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) fetchDataMahasiswa();
    else setMahasiswa([]);
  }, [user]);

  const saveUserSession = async (value: User) => {
    try {
      await AsyncStorage.setItem(
        USER_STORAGE_KEY,
        JSON.stringify({ uid: value.uid, email: value.email })
      );
    } catch (e) {
      console.error("Storage Error", e);
    }
  };
  const removeUserSession = async () => {
    try {
      await AsyncStorage.removeItem(USER_STORAGE_KEY);
    } catch (e) {
      console.error("Storage Error", e);
    }
  };

  const handleAuthAction = async () => {
    if (!email || !password) {
      Alert.alert("Perhatian", "Email dan Password wajib diisi");
      return;
    }
    try {
      if (isRegisterMode) {
        await createUserWithEmailAndPassword(auth, email, password);
        await signOut(auth);
        Alert.alert("Sukses", "Akun berhasil dibuat! Silakan login.");
        setIsRegisterMode(false);
        setEmail("");
        setPassword("");
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error: any) {
      Alert.alert("Gagal", error.message);
    }
  };
  const handleLogout = async () => {
    try {
      await signOut(auth);
      setMahasiswa([]);
      setEmail("");
      setPassword("");
      setUser(null);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchDataMahasiswa = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "mahasiswa"));
      const dataList: Mahasiswa[] = querySnapshot.docs.map((doc) => {
        const data: any = doc.data();
        const angkatanNum = data.angkatan ? Number(data.angkatan) : 0;
        return {
          id: doc.id,
          nama: data.nama || "Tanpa Nama",
          nim: data.nim || "-",
          jurusan: data.jurusan || "-",
          angkatan: isNaN(angkatanNum) ? 0 : angkatanNum,
        };
      });
      setMahasiswa(dataList);
    } catch (error: any) {
      Alert.alert("Kesalahan", error.message);
    }
  };

  const handleAddData = async () => {
    if (!inputNama || !inputNim || !inputJurusan || !inputAngkatan) {
      Alert.alert("Perhatian", "Semua kolom wajib diisi!");
      return;
    }
    try {
      await addDoc(collection(db, "mahasiswa"), {
        nama: inputNama,
        nim: inputNim,
        jurusan: inputJurusan,
        angkatan: parseInt(inputAngkatan),
      });
      Alert.alert("Sukses", "Data mahasiswa berhasil ditambahkan!");
      setInputNama("");
      setInputNim("");
      setInputJurusan("");
      setInputAngkatan("");
      setIsAddMode(false);
      fetchDataMahasiswa();
    } catch (error: any) {
      Alert.alert("Gagal Simpan", error.message);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDataMahasiswa();
    setRefreshing(false);
  }, []);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F3F4F6" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        {user ? (
          <View style={styles.mainContainer}>
            <View style={styles.headerBox}>
              <View>
                <Text style={styles.headerTitle}>Data Mahasiswa</Text>
                <Text style={styles.headerSubtitle}>{user.email}</Text>
              </View>
              <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
                <Ionicons name="power" size={20} color="#DC2626" />
              </TouchableOpacity>
            </View>

            {isAddMode ? (
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ padding: 20 }}
              >
                <View style={styles.formCard}>
                  <View style={styles.formTitleContainer}>
                    <Text style={styles.sectionTitle}>Tambah Data Baru</Text>
                  </View>

                  <Text style={styles.label}>Nama Lengkap</Text>
                  <TextInput
                    style={styles.input}
                    value={inputNama}
                    onChangeText={setInputNama}
                    placeholder="Masukkan nama lengkap"
                  />

                  <Text style={styles.label}>NIM</Text>
                  <TextInput
                    style={styles.input}
                    value={inputNim}
                    onChangeText={setInputNim}
                    keyboardType="numeric"
                    placeholder="Nomor Induk Mahasiswa"
                  />

                  <Text style={styles.label}>Jurusan</Text>
                  <TextInput
                    style={styles.input}
                    value={inputJurusan}
                    onChangeText={setInputJurusan}
                    placeholder="Contoh: Informatika"
                  />

                  <Text style={styles.label}>Angkatan</Text>
                  <TextInput
                    style={styles.input}
                    value={inputAngkatan}
                    onChangeText={setInputAngkatan}
                    keyboardType="numeric"
                    placeholder="Tahun masuk"
                  />

                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={styles.btnCancel}
                      onPress={() => setIsAddMode(false)}
                    >
                      <Text style={styles.btnCancelText}>Batal</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.btnSave}
                      onPress={handleAddData}
                    >
                      <Text style={styles.btnSaveText}>Simpan</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            ) : (
              <View style={{ flex: 1 }}>
                <FlatList
                  data={mahasiswa}
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={{
                    padding: 20,
                    paddingBottom: 80,
                  }}
                  refreshControl={
                    <RefreshControl
                      refreshing={refreshing}
                      onRefresh={onRefresh}
                    />
                  }
                  renderItem={({ item }) => (
                    <View style={styles.newCard}>
                      <View style={styles.cardLeft}>
                        <View style={styles.avatarContainer}>
                          <Text style={styles.avatarText}>
                            {item.nama.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.cardRight}>
                        <Text style={styles.cardName}>{item.nama}</Text>
                        <Text style={styles.cardNim}>{item.nim}</Text>

                        <View style={styles.badgeContainer}>
                          <View style={styles.badgeBlue}>
                            <Text style={styles.badgeTextBlue}>
                              {item.jurusan}
                            </Text>
                          </View>
                          <View style={styles.badgeGray}>
                            <Text style={styles.badgeTextGray}>
                              {String(item.angkatan)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  )}
                  ListEmptyComponent={
                    <View style={styles.emptyState}>
                      <Ionicons
                        name="documents-outline"
                        size={48}
                        color="#CBD5E1"
                      />
                      <Text style={styles.emptyText}>
                        Belum ada data mahasiswa.
                      </Text>
                    </View>
                  }
                />

                <TouchableOpacity
                  style={styles.fab}
                  onPress={() => setIsAddMode(true)}
                >
                  <Ionicons name="add" size={28} color="white" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.scrollCenter}>
            <View style={styles.authCard}>
              <View style={styles.logoContainer}>
                <Ionicons name="school" size={32} color="#2563EB" />
              </View>

              <Text style={styles.authTitleMain}>Data Mahasiswa</Text>
              <Text style={styles.authSubtitle}>
                {isRegisterMode ? "Buat akun baru" : "Login ke aplikasi"}
              </Text>

              <TextInput
                style={styles.authInput}
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <TextInput
                style={styles.authInput}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={handleAuthAction}
              >
                <Text style={styles.btnPrimaryText}>
                  {isRegisterMode ? "Daftar" : "Masuk"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setIsRegisterMode(!isRegisterMode);
                  setEmail("");
                  setPassword("");
                }}
                style={{ marginTop: 20, alignItems: "center" }}
              >
                <Text style={styles.linkText}>
                  {isRegisterMode
                    ? "Sudah punya akun? Login"
                    : "Belum punya akun? Daftar"}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// STYLES BARU
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" }, // Background sedikit lebih terang
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  scrollCenter: { flexGrow: 1, justifyContent: "center", padding: 20 },
  mainContainer: { flex: 1 },

  // HEADER
  headerBox: {
    backgroundColor: "white",
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    // Shadow halus untuk header
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    zIndex: 10,
  },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#0F172A" },
  headerSubtitle: { fontSize: 12, color: "#64748B" },
  logoutBtn: { padding: 8, borderRadius: 8, backgroundColor: "#FEE2E2" },

  // DESIGN KARTU BARU (New Card Style)
  newCard: {
    backgroundColor: "white",
    borderRadius: 16,
    marginBottom: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "flex-start",
    // Shadow modern
    shadowColor: "#64748B",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardLeft: {
    marginRight: 16,
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#EFF6FF", // Biru sangat muda
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2563EB",
  },
  cardRight: {
    flex: 1,
  },
  cardName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 2,
  },
  cardNim: {
    fontSize: 13,
    color: "#64748B",
    marginBottom: 10,
  },
  badgeContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  badgeBlue: {
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeTextBlue: {
    fontSize: 11,
    fontWeight: "600",
    color: "#1D4ED8",
  },
  badgeGray: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeTextGray: {
    fontSize: 11,
    fontWeight: "600",
    color: "#475569",
  },

  // FAB (Floating Action Button)
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#2563EB",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },

  // FORM Styles
  formCard: {
    backgroundColor: "white",
    padding: 24,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  formTitleContainer: { marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#1F2937" },
  label: { fontSize: 13, fontWeight: "600", marginBottom: 6, color: "#475569" },
  input: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 14,
    backgroundColor: "#F8FAFC",
    color: "#1E293B",
  },
  btnRow: { flexDirection: "row", gap: 12, marginTop: 8 },
  btnSave: {
    flex: 1,
    backgroundColor: "#2563EB",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  btnSaveText: { color: "white", fontWeight: "600", fontSize: 14 },
  btnCancel: {
    flex: 1,
    backgroundColor: "white",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  btnCancelText: { color: "#475569", fontWeight: "600", fontSize: 14 },

  // AUTH Styles
  authCard: {
    backgroundColor: "white",
    padding: 32,
    borderRadius: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 5,
  },
  logoContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  authTitleMain: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 4,
  },
  authSubtitle: { fontSize: 14, color: "#64748B", marginBottom: 24 },
  authInput: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    backgroundColor: "#F8FAFC",
    fontSize: 14,
  },
  btnPrimary: {
    width: "100%",
    backgroundColor: "#2563EB",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 12,
  },
  btnPrimaryText: { color: "white", fontWeight: "600", fontSize: 15 },
  linkText: { color: "#2563EB", fontWeight: "600", fontSize: 13 },

  emptyState: { alignItems: "center", marginTop: 60 },
  emptyText: { color: "#94A3B8", marginTop: 12, fontSize: 14 },
});
