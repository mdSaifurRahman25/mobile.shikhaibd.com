import { useCallback, useEffect, useState } from "react";
import {
  SafeAreaView,
  Text,
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { api } from "./src/services/api";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import type { MobileCourseItem } from "./src/types/course.types";
import type { MobileEnrollmentItem } from "./src/types/enrollment.types";

type TabKey = "courses" | "learning" | "account";

function ShikhaiMobileShell() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>("courses");
  const [search, setSearch] = useState("");
  const [courses, setCourses] = useState<MobileCourseItem[]>([]);
  const [enrollments, setEnrollments] = useState<MobileEnrollmentItem[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<MobileCourseItem | null>(
    null
  );
  const [enrolling, setEnrolling] = useState(false);
  const [statusText, setStatusText] = useState("Loading courses...");

  const loadCourses = useCallback(async (query: string) => {
    try {
      const path = query.trim()
        ? `/courses?q=${encodeURIComponent(query.trim())}`
        : "/courses";
      const res = await api.get<MobileCourseItem[]>(path);
      setCourses(res.data.data ?? []);
      setStatusText("Live • Connected to ShikhaiBD API");
    } catch {
      setStatusText("API offline (check EXPO_PUBLIC_API_URL)");
    }
  }, []);

  const loadEnrollments = useCallback(async () => {
    if (!user) {
      setEnrollments([]);
      return;
    }
    try {
      const res = await api.get<MobileEnrollmentItem[]>("/enrollments/my");
      setEnrollments(res.data.data ?? []);
    } catch {
      setEnrollments([]);
    }
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCourses(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, loadCourses]);

  useEffect(() => {
    void loadEnrollments();
  }, [loadEnrollments]);

  const handleEnroll = async (course: MobileCourseItem) => {
    if (!user) {
      Alert.alert("Sign in required", "Please sign in first to enroll.");
      return;
    }
    setEnrolling(true);
    try {
      await api.post("/enrollments", { courseId: course._id });
      Alert.alert(
        "Enrollment Created",
        course.price === 0
          ? "You are enrolled! Check My Learning."
          : "Pending enrollment created. Complete SSLCommerz/EPS payment on web checkout."
      );
      await loadEnrollments();
    } catch (err) {
      Alert.alert(
        "Enrollment Error",
        err instanceof Error ? err.message : "Could not enroll."
      );
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.brand}>
          ShikhaiBD<Text style={styles.brandAccent}>BD</Text>
        </Text>
        <Text style={styles.status}>{statusText}</Text>
      </View>

      <View style={styles.content}>
        {activeTab === "courses" && !selectedCourse && (
          <>
            <TextInput
              style={styles.searchInput}
              placeholder="Search courses..."
              placeholderTextColor="#71717a"
              value={search}
              onChangeText={setSearch}
            />
            <FlatList
              data={courses}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => {
                const remaining = Math.max(
                  0,
                  item.seatLimit - item.enrolledCount
                );
                return (
                  <TouchableOpacity
                    style={styles.card}
                    onPress={() => setSelectedCourse(item)}
                  >
                    <Text style={styles.cardMeta}>
                      {item.category} • {item.level}
                    </Text>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <View style={styles.cardFooter}>
                      <Text style={styles.cardPrice}>
                        {item.price === 0 ? "Free" : `৳${item.price}`}
                      </Text>
                      <Text style={styles.cardSeats}>
                        {remaining > 0 ? `${remaining} seats left` : "Full"}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTitle}>No courses found</Text>
                  <Text style={styles.emptySubtitle}>
                    Published courses from api.shikhaibd.com appear here.
                  </Text>
                </View>
              }
            />
          </>
        )}

        {activeTab === "courses" && selectedCourse && (
          <ScrollView style={styles.detailCard}>
            <TouchableOpacity
              onPress={() => setSelectedCourse(null)}
              style={styles.backBtn}
            >
              <Text style={styles.backBtnText}>← Back to Courses</Text>
            </TouchableOpacity>
            <Text style={styles.cardMeta}>
              {selectedCourse.category} • {selectedCourse.level}
            </Text>
            <Text style={styles.detailTitle}>{selectedCourse.title}</Text>
            <Text style={styles.detailPrice}>
              {selectedCourse.price === 0
                ? "Free"
                : `৳${selectedCourse.price} BDT`}
            </Text>
            <Text style={styles.detailSeats}>
              Seats: {selectedCourse.enrolledCount} / {selectedCourse.seatLimit}{" "}
              enrolled
            </Text>
            <Text style={styles.detailDesc}>{selectedCourse.description}</Text>

            <TouchableOpacity
              style={[
                styles.enrollBtn,
                (enrolling ||
                  selectedCourse.enrolledCount >= selectedCourse.seatLimit) &&
                  styles.enrollBtnDisabled,
              ]}
              disabled={
                enrolling ||
                selectedCourse.enrolledCount >= selectedCourse.seatLimit
              }
              onPress={() => void handleEnroll(selectedCourse)}
            >
              <Text style={styles.logoutText}>
                {selectedCourse.enrolledCount >= selectedCourse.seatLimit
                  ? "Batch Full"
                  : enrolling
                    ? "Enrolling..."
                    : "Enroll Now"}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {activeTab === "learning" && (
          <FlatList
            data={enrollments}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => {
              const title =
                typeof item.courseId === "object"
                  ? item.courseId.title
                  : "Course";
              return (
                <View style={styles.card}>
                  <Text style={styles.cardMeta}>Status: {item.status}</Text>
                  <Text style={styles.cardTitle}>{title}</Text>
                  <Text style={styles.cardPrice}>
                    {item.amount === 0 ? "Free" : `৳${item.amount}`}
                  </Text>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>My Enrolled Courses</Text>
                <Text style={styles.emptySubtitle}>
                  {user
                    ? `Signed in as ${user.name}. Enroll in a course to see it here.`
                    : "Sign in to view your enrolled courses and status."}
                </Text>
              </View>
            }
          />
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
            onPress={() => {
              setSelectedCourse(null);
              setActiveTab(tab.key);
            }}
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
  searchInput: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    backgroundColor: "rgba(255,255,255,0.04)",
    paddingHorizontal: 14,
    color: "#ffffff",
    marginBottom: 14,
  },
  card: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    marginBottom: 12,
  },
  cardMeta: { color: "#818cf8", fontSize: 11, textTransform: "uppercase" },
  cardTitle: { color: "#ffffff", fontSize: 16, fontWeight: "600", marginTop: 4 },
  cardFooter: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardPrice: { color: "#22d3ee", fontSize: 15, fontWeight: "700", marginTop: 6 },
  cardSeats: { color: "#34d399", fontSize: 12 },
  detailCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  backBtn: { marginBottom: 12 },
  backBtnText: { color: "#818cf8", fontSize: 13, fontWeight: "600" },
  detailTitle: { color: "#ffffff", fontSize: 20, fontWeight: "700", marginTop: 6 },
  detailPrice: { color: "#22d3ee", fontSize: 18, fontWeight: "700", marginTop: 8 },
  detailSeats: { color: "#34d399", fontSize: 13, marginTop: 4 },
  detailDesc: { color: "#d4d4d8", fontSize: 14, lineHeight: 22, marginTop: 14 },
  enrollBtn: {
    marginTop: 20,
    backgroundColor: "#6366f1",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  enrollBtnDisabled: { opacity: 0.5 },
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
