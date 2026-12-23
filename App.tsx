import { useEffect, useState } from "react";
import {
  SafeAreaView,
  Text,
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { api } from "./src/services/api";
import { AuthProvider, useAuth } from "./src/context/AuthContext";

interface Course {
  _id: string;
  title: string;
  slug: string;
  price?: number;
}

type TabKey = "courses" | "learning" | "account";

function ShikhaiMobileShell() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>("courses");
  const [courses, setCourses] = useState<Course[]>([]);
  const [statusText, setStatusText] = useState("Connecting to Shikhai API...");

  useEffect(() => {
    api
      .get<Course[]>("/courses")
      .then((res) => {
        setCourses(res.data.data ?? []);
        setStatusText("Live • Option A Dark Indigo/Cyan");
      })
      .catch(() => setStatusText("API offline (start api.shikhaibd.com)"));
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.brand}>
          Shikhai<Text style={styles.brandAccent}>BD</Text>
        </Text>
        <Text style={styles.status}>{statusText}</Text>
      </View>

      <View style={styles.content}>
        {activeTab === "courses" && (
          <FlatList
            data={courses}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                {typeof item.price === "number" && (
                  <Text style={styles.cardPrice}>৳{item.price}</Text>
                )}
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No courses published yet</Text>
                <Text style={styles.emptySubtitle}>
                  Courses from api.shikhaibd.com will appear here automatically.
                </Text>
              </View>
            }
          />
        )}

        {activeTab === "learning" && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>My Enrolled Courses</Text>
            <Text style={styles.emptySubtitle}>
              {user
                ? `Signed in as ${user.name}. Your paid courses will appear here.`
                : "Sign in to view your enrolled courses and video lessons."}
            </Text>
          </View>
        )}

        {activeTab === "account" && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>
              {user ? user.name : "Student Account"}
            </Text>
            <Text style={styles.emptySubtitle}>
              {user
                ? `${user.email} • Role: ${user.role}`
                : "Not signed in yet."}
            </Text>
            {user && (
              <TouchableOpacity
                style={styles.logoutBtn}
                onPress={() => void logout()}
              >
                <Text style={styles.logoutText}>Sign Out</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      <View style={styles.tabBar}>
        {(
          [
            { key: "courses", label: "Courses" },
            { key: "learning", label: "My Learning" },
            { key: "account", label: "Account" },
          ] as const
        ).map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tabItem,
              activeTab === tab.key && styles.tabItemActive,
            ]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text
              style={[
                styles.tabLabel,
                activeTab === tab.key && styles.tabLabelActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ShikhaiMobileShell />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  brand: { fontSize: 22, fontWeight: "700", color: "#ffffff" },
  brandAccent: { color: "#818cf8" },
  status: { marginTop: 4, fontSize: 12, color: "#94a3b8" },
  content: { flex: 1, padding: 16 },
  card: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    marginBottom: 12,
  },
  cardTitle: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  cardPrice: { marginTop: 6, color: "#22d3ee", fontSize: 14, fontWeight: "700" },
  emptyBox: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  emptyTitle: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  emptySubtitle: { color: "#a1a1aa", fontSize: 13, marginTop: 6, lineHeight: 20 },
  logoutBtn: {
    marginTop: 16,
    backgroundColor: "#6366f1",
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
  },
  logoutText: { color: "#ffffff", fontWeight: "600", fontSize: 14 },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
    backgroundColor: "#09090b",
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 10,
  },
  tabItemActive: { backgroundColor: "rgba(99,102,241,0.18)" },
  tabLabel: { color: "#a1a1aa", fontSize: 12, fontWeight: "600" },
  tabLabelActive: { color: "#22d3ee" },
});
