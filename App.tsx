import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Linking,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { api } from "./src/services/api";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import type {
  MobileAnnouncementItem,
  MobileExamItem,
  MobileLeadItem,
  OwnerCourseItem,
  OwnerDashboardData,
  OwnerEnrollmentItem,
} from "./src/types/dashboard.types";

type ManagerTab = "overview" | "courses" | "notices" | "account";
type LoginMode = "owner" | "staff";

function SkeletonBox({ height = 72 }: { height?: number }) {
  return <View style={[styles.skeletonBox, { height }]} />;
}

function OwnerLoginScreen() {
  const { login } = useAuth();
  const [mode, setMode] = useState<LoginMode>("owner");
  const [academySlug, setAcademySlug] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSignIn = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Missing Fields", "Please enter your email and password.");
      return;
    }
    if (mode === "staff" && !academySlug.trim()) {
      Alert.alert(
        "Academy Code Required",
        "Enter your academy subdomain slug (e.g., jahangirkabir)."
      );
      return;
    }
    setSubmitting(true);
    try {
      await login({
        email: email.trim(),
        password,
        academySlug: mode === "staff" ? academySlug.trim() : undefined,
      });
    } catch (err) {
      Alert.alert(
        "Sign In Failed",
        err instanceof Error ? err.message : "Could not sign in."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.authContainer}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.authScroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandBadge}>
          <Text style={styles.brandBadgeText}>SHIKHAIBD MANAGER</Text>
        </View>
        <Text style={styles.authTitle}>Academy Manager App</Text>
        <Text style={styles.authSubtitle}>
          Manage your multi-tenant academy courses, students, payouts, notices,
          and leads from anywhere.
        </Text>

        {/* Login Mode Toggle */}
        <View style={styles.modeSwitch}>
          <TouchableOpacity
            onPress={() => setMode("owner")}
            style={[
              styles.modePill,
              mode === "owner" && styles.modePillActive,
            ]}
          >
            <Text
              style={[
                styles.modePillText,
                mode === "owner" && styles.modePillTextActive,
              ]}
            >
              Academy Owner
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMode("staff")}
            style={[
              styles.modePill,
              mode === "staff" && styles.modePillActive,
            ]}
          >
            <Text
              style={[
                styles.modePillText,
                mode === "staff" && styles.modePillTextActive,
              ]}
            >
              Academy Staff
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.formCard}>
          {mode === "staff" && (
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Academy Subdomain / Code</Text>
              <TextInput
                value={academySlug}
                onChangeText={setAcademySlug}
                autoCapitalize="none"
                placeholder="e.g., jahangirkabir"
                placeholderTextColor="#94A3B8"
                style={styles.input}
              />
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Email Address</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="owner@academy.com"
              placeholderTextColor="#94A3B8"
              style={styles.input}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor="#94A3B8"
              style={styles.input}
            />
          </View>

          <TouchableOpacity
            disabled={submitting}
            onPress={() => void handleSignIn()}
            style={[styles.primaryBtn, submitting && { opacity: 0.65 }]}
          >
            <Text style={styles.primaryBtnText}>
              {submitting ? "Signing In..." : "Sign In to Workspace"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.studentNoticeBox}>
          <Text style={styles.studentNoticeTitle}>Are you a Student?</Text>
          <Text style={styles.studentNoticeText}>
            This companion app is strictly for Academy Owners &amp; Staff.
            Students should sign in directly through their academy&apos;s own
            branded website or dedicated Academy App.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function AcademyManagerShell() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<ManagerTab>("overview");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [dashboard, setDashboard] = useState<OwnerDashboardData | null>(null);
  const [leads, setLeads] = useState<MobileLeadItem[]>([]);
  const [announcements, setAnnouncements] = useState<MobileAnnouncementItem[]>(
    []
  );

  const [exams, setExams] = useState<MobileExamItem[]>([]);

  // Quick Announcement Composer
  const [noticeCourseId, setNoticeCourseId] = useState("");
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeMessage, setNoticeMessage] = useState("");
  const [postingNotice, setPostingNotice] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    try {
      const [dashRes, annRes, leadsRes, examsRes] = await Promise.allSettled([
        api.get<OwnerDashboardData>("/dashboard/instructor"),
        api.get<MobileAnnouncementItem[]>("/announcements/manage"),
        api.get<MobileLeadItem[]>("/cms/manage/leads"),
        api.get<MobileExamItem[]>("/exams/manage"),
      ]);

      if (dashRes.status === "fulfilled" && dashRes.value.data.data) {
        const d = dashRes.value.data.data;
        setDashboard(d);
        if (!noticeCourseId && d.courses && d.courses.length > 0) {
          setNoticeCourseId(d.courses[0]._id);
        }
      }
      if (annRes.status === "fulfilled" && annRes.value.data.data) {
        setAnnouncements(annRes.value.data.data);
      }
      if (leadsRes.status === "fulfilled" && leadsRes.value.data.data) {
        setLeads(leadsRes.value.data.data);
      }
      if (examsRes.status === "fulfilled" && examsRes.value.data.data) {
        setExams(examsRes.value.data.data);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [noticeCourseId]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const onRefresh = () => {
    setRefreshing(true);
    void loadWorkspaceData();
  };

  const academyName =
    dashboard?.academy?.academyName || user?.academyName || "My Academy";
  const academySlug = dashboard?.academy?.academySlug || user?.academySlug;
  const customDomain = dashboard?.academy?.customDomain || user?.customDomain;
  const liveUrl = customDomain
    ? `https://${customDomain}`
    : academySlug
    ? `https://${academySlug}.shikhaibd.com`
    : "https://app.shikhaibd.com";

  const courses: OwnerCourseItem[] = dashboard?.courses ?? [];
  const enrollments: OwnerEnrollmentItem[] = dashboard?.enrollments ?? [];
  const pendingEnrollments = enrollments.filter((e) => e.status === "Paid");
  const kpis = dashboard?.kpis;

  const handleShareAcademy = async () => {
    try {
      await Share.share({
        message: `Explore courses at ${academyName}: ${liveUrl}`,
      });
    } catch {
      // Ignore cancel
    }
  };

  const handleApproveEnrollment = async (enrollmentId: string) => {
    try {
      await api.patch(`/enrollments/${enrollmentId}/approve`, {});
      Alert.alert("Approved", "Student now has instant access to the course.");
      void loadWorkspaceData();
    } catch (err) {
      Alert.alert(
        "Approval Failed",
        err instanceof Error ? err.message : "Could not approve enrollment."
      );
    }
  };

  const handlePostAnnouncement = async () => {
    if (!noticeCourseId || !noticeTitle.trim() || !noticeMessage.trim()) {
      Alert.alert(
        "Incomplete Notice",
        "Please choose a course and write both a title and message."
      );
      return;
    }
    setPostingNotice(true);
    try {
      await api.post("/announcements", {
        courseId: noticeCourseId,
        title: noticeTitle.trim(),
        message: noticeMessage.trim(),
      });
      setNoticeTitle("");
      setNoticeMessage("");
      Alert.alert("Published", "Announcement sent to all enrolled students.");
      void loadWorkspaceData();
    } catch (err) {
      Alert.alert(
        "Could Not Post",
        err instanceof Error ? err.message : "Failed to publish announcement."
      );
    } finally {
      setPostingNotice(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Top Charcoal Header */}
      <View style={styles.topHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerSubtitle}>SHIKHAIBD MANAGER</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {academyName}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => void handleShareAcademy()}
          style={styles.headerActionBtn}
        >
          <Text style={styles.headerActionText}>Share Link</Text>
        </TouchableOpacity>
      </View>

      {/* Scrollable Content Canvas */}
      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#1B6B44"
          />
        }
      >
        {loading ? (
          <View style={{ gap: 12 }}>
            <SkeletonBox height={96} />
            <View style={styles.kpiGrid}>
              <View style={{ flex: 1 }}>
                <SkeletonBox height={86} />
              </View>
              <View style={{ flex: 1 }}>
                <SkeletonBox height={86} />
              </View>
            </View>
            <SkeletonBox height={120} />
          </View>
        ) : (
          <>
            {/* TAB 1: OVERVIEW */}
            {tab === "overview" && (
              <View style={{ gap: 14 }}>
                <View style={styles.kpiGrid}>
                  <View style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>Total Courses</Text>
                    <Text style={styles.kpiValue}>
                      {kpis?.totalCourses ?? courses.length}
                    </Text>
                    <Text style={styles.kpiHint}>
                      {kpis?.publishedCourses ?? 0} published
                    </Text>
                  </View>
                  <View style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>Enrolled Students</Text>
                    <Text style={styles.kpiValue}>
                      {kpis?.totalStudents ?? enrollments.length}
                    </Text>
                    <Text style={styles.kpiHint}>Active learners</Text>
                  </View>
                </View>

                <View style={styles.kpiGrid}>
                  <View style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>Total Earnings</Text>
                    <Text style={[styles.kpiValue, { color: "#1B6B44" }]}>
                      ৳{(kpis?.totalRevenueBDT ?? 0).toLocaleString()}
                    </Text>
                    <Text style={styles.kpiHint}>
                      Plan: {(dashboard?.academy?.subscriptionPlan || "free").toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>Awaiting Approval</Text>
                    <Text style={[styles.kpiValue, { color: "#B45309" }]}>
                      {kpis?.pendingApprovals ?? pendingEnrollments.length}
                    </Text>
                    <Text style={styles.kpiHint}>Paid seats to review</Text>
                  </View>
                </View>

                <View style={styles.liveUrlBanner}>
                  <Text style={styles.liveUrlLabel}>YOUR LIVE ACADEMY WEBSITE</Text>
                  <Text style={styles.liveUrlText}>{liveUrl}</Text>
                  <View style={styles.liveUrlActions}>
                    <TouchableOpacity
                      onPress={() => void Linking.openURL(liveUrl)}
                      style={styles.liveUrlBtn}
                    >
                      <Text style={styles.liveUrlBtnText}>Open Storefront</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => void handleShareAcademy()}
                      style={styles.liveUrlGhostBtn}
                    >
                      <Text style={styles.liveUrlGhostText}>Share URL</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {pendingEnrollments.length > 0 && (
                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>
                      Pending Approvals ({pendingEnrollments.length})
                    </Text>
                    {pendingEnrollments.slice(0, 5).map((enr) => (
                      <View key={enr._id} style={styles.listRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.rowTitle}>
                            {enr.studentId?.name || "Student"}
                          </Text>
                          <Text style={styles.rowSub}>
                            {enr.courseId?.title || "Course"}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => void handleApproveEnrollment(enr._id)}
                          style={styles.approveBtn}
                        >
                          <Text style={styles.approveBtnText}>Approve</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* TAB 2: COURSES & STUDENTS */}
            {tab === "courses" && (
              <View style={{ gap: 12 }}>
                <Text style={styles.pageHeading}>
                  Your Courses ({courses.length})
                </Text>
                {courses.length === 0 ? (
                  <View style={styles.sectionCard}>
                    <Text style={styles.emptyText}>
                      No courses yet. Create your first course on the web
                      dashboard at app.shikhaibd.com.
                    </Text>
                  </View>
                ) : (
                  courses.map((c) => (
                    <View key={c._id} style={styles.sectionCard}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.categoryBadge}>{c.category}</Text>
                        <Text
                          style={[
                            styles.statusBadge,
                            {
                              color: c.isPublished ? "#166534" : "#92400E",
                              backgroundColor: c.isPublished
                                ? "#DCFCE7"
                                : "#FEF3C7",
                            },
                          ]}
                        >
                          {c.isPublished ? "Published" : "Draft"}
                        </Text>
                      </View>
                      <Text style={styles.courseTitle}>{c.title}</Text>
                      <View style={[styles.rowBetween, { marginTop: 8 }]}>
                        <Text style={styles.coursePrice}>
                          {c.price === 0
                            ? "Free"
                            : `৳${c.price.toLocaleString()}`}
                        </Text>
                        <Text style={styles.rowSub}>
                          {c.enrolledCount} /{" "}
                          {c.isUnlimitedSeats ? "∞" : c.seatLimit} students
                        </Text>
                      </View>
                    </View>
                  ))
                )}

                {/* Live Exams & Model Tests Overview */}
                <View style={[styles.sectionCard, { marginTop: 4 }]}>
                  <Text style={styles.sectionTitle}>
                    Exams &amp; Model Tests ({exams.length})
                  </Text>
                  {exams.length === 0 ? (
                    <Text style={styles.emptyText}>
                      No MCQ exams created yet. Create module quizzes or BCS /
                      HSC model tests from your web dashboard.
                    </Text>
                  ) : (
                    exams.map((ex) => (
                      <View
                        key={ex._id}
                        style={{
                          paddingVertical: 10,
                          borderTopWidth: 1,
                          borderTopColor: "#EFECE6",
                        }}
                      >
                        <View style={styles.rowBetween}>
                          <Text style={styles.categoryBadge}>
                            {ex.mode === "model_test"
                              ? "Model Test"
                              : "Module Quiz"}
                            {ex.negativeMarkingPerWrong > 0
                              ? ` • -${ex.negativeMarkingPerWrong}`
                              : ""}
                          </Text>
                          <Text
                            style={[
                              styles.statusBadge,
                              {
                                color: ex.isPublished ? "#166534" : "#92400E",
                                backgroundColor: ex.isPublished
                                  ? "#DCFCE7"
                                  : "#FEF3C7",
                              },
                            ]}
                          >
                            {ex.isPublished ? "Live" : "Draft"}
                          </Text>
                        </View>
                        <Text style={styles.courseTitle}>{ex.title}</Text>
                        <View style={[styles.rowBetween, { marginTop: 6 }]}>
                          <Text style={styles.rowSub}>
                            {ex.questionCount ?? 0} Qs •{" "}
                            {ex.durationMinutes > 0
                              ? `${ex.durationMinutes} min`
                              : "Untimed"}
                          </Text>
                          <Text style={styles.rowSub}>
                            {ex.attemptCount ?? 0} attempts
                            {typeof ex.avgScore === "number" &&
                            (ex.attemptCount ?? 0) > 0
                              ? ` • Avg ${ex.avgScore.toFixed(1)}`
                              : ""}
                          </Text>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}

            {/* TAB 3: NOTICES & LEADS */}
            {tab === "notices" && (
              <View style={{ gap: 14 }}>
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>
                    Post Course Announcement
                  </Text>
                  {courses.length > 0 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={{ marginBottom: 10 }}
                    >
                      {courses.map((c) => {
                        const selected = noticeCourseId === c._id;
                        return (
                          <TouchableOpacity
                            key={c._id}
                            onPress={() => setNoticeCourseId(c._id)}
                            style={[
                              styles.chip,
                              selected && styles.chipActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                selected && styles.chipTextActive,
                              ]}
                              numberOfLines={1}
                            >
                              {c.title}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  )}

                  <TextInput
                    value={noticeTitle}
                    onChangeText={setNoticeTitle}
                    placeholder="Notice title (e.g., Friday Live Class Link)"
                    placeholderTextColor="#94A3B8"
                    style={[styles.input, { marginBottom: 10 }]}
                  />
                  <TextInput
                    value={noticeMessage}
                    onChangeText={setNoticeMessage}
                    placeholder="Write details for enrolled students..."
                    placeholderTextColor="#94A3B8"
                    multiline
                    numberOfLines={3}
                    style={[
                      styles.input,
                      { minHeight: 78, textAlignVertical: "top", marginBottom: 12 },
                    ]}
                  />
                  <TouchableOpacity
                    disabled={postingNotice}
                    onPress={() => void handlePostAnnouncement()}
                    style={[
                      styles.primaryBtn,
                      postingNotice && { opacity: 0.65 },
                    ]}
                  >
                    <Text style={styles.primaryBtnText}>
                      {postingNotice ? "Publishing..." : "Publish Announcement"}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>
                    Recent Website Leads ({leads.length})
                  </Text>
                  {leads.length === 0 ? (
                    <Text style={styles.emptyText}>
                      No contact inquiries yet.
                    </Text>
                  ) : (
                    leads.slice(0, 6).map((lead) => (
                      <View key={lead._id} style={styles.listRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.rowTitle}>
                            {lead.name || lead.email}
                          </Text>
                          <Text style={styles.rowSub} numberOfLines={2}>
                            {lead.subject ? `${lead.subject}: ` : ""}
                            {lead.message}
                          </Text>
                        </View>
                      </View>
                    ))
                  )}
                </View>

                {announcements.length > 0 && (
                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>
                      Recent Announcements ({announcements.length})
                    </Text>
                    {announcements.slice(0, 4).map((a) => (
                      <View key={a._id} style={styles.listRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.rowTitle}>{a.title}</Text>
                          <Text style={styles.rowSub} numberOfLines={2}>
                            {a.message}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* TAB 4: ACCOUNT */}
            {tab === "account" && (
              <View style={{ gap: 14 }}>
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Manager Profile</Text>
                  <Text style={styles.rowTitle}>{user?.name}</Text>
                  <Text style={styles.rowSub}>{user?.email}</Text>
                  <Text style={[styles.rowSub, { marginTop: 6 }]}>
                    Role: {(user?.role || "instructor").toUpperCase()} • Plan:{" "}
                    {(dashboard?.academy?.subscriptionPlan || "free").toUpperCase()}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() =>
                    void Linking.openURL("https://app.shikhaibd.com/dashboard")
                  }
                  style={styles.secondaryBtn}
                >
                  <Text style={styles.secondaryBtnText}>
                    Open Full Web CMS &amp; Builder
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => void logout()}
                  style={styles.dangerBtn}
                >
                  <Text style={styles.dangerBtnText}>Sign Out</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Bottom Tab Bar */}
      <View style={styles.tabBar}>
        {(
          [
            { id: "overview", label: "Overview" },
            { id: "courses", label: "Courses" },
            { id: "notices", label: "Notices" },
            { id: "account", label: "Account" },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => setTab(item.id)}
              style={[styles.tabItem, active && styles.tabItemActive]}
            >
              <Text
                style={[styles.tabLabel, active && styles.tabLabelActive]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

function RootRouter() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <SafeAreaView style={styles.authContainer}>
        <View style={{ padding: 24, gap: 14 }}>
          <SkeletonBox height={44} />
          <SkeletonBox height={140} />
          <SkeletonBox height={90} />
        </View>
      </SafeAreaView>
    );
  }

  return user ? <AcademyManagerShell /> : <OwnerLoginScreen />;
}

export default function App() {
  return (
    <AuthProvider>
      <RootRouter />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#16181D" },
  authContainer: { flex: 1, backgroundColor: "#F7F5F0" },
  authScroll: { padding: 24, paddingTop: 48, gap: 14 },
  brandBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#E8F4EE",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  brandBadgeText: {
    color: "#1B6B44",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  authTitle: { fontSize: 28, fontWeight: "800", color: "#16181D" },
  authSubtitle: { fontSize: 14, lineHeight: 20, color: "#57534E" },
  modeSwitch: {
    flexDirection: "row",
    backgroundColor: "#EAE6DD",
    padding: 4,
    borderRadius: 12,
    marginTop: 6,
  },
  modePill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: "center",
  },
  modePillActive: { backgroundColor: "#1B6B44" },
  modePillText: { fontSize: 13, fontWeight: "700", color: "#44403C" },
  modePillTextActive: { color: "#FFFFFF" },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E5E0D6",
    gap: 12,
  },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: "#292524" },
  input: {
    borderWidth: 1,
    borderColor: "#D8D3C8",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: "#16181D",
  },
  primaryBtn: {
    backgroundColor: "#1B6B44",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  primaryBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  secondaryBtn: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D8D3C8",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  secondaryBtnText: { color: "#16181D", fontSize: 14, fontWeight: "700" },
  dangerBtn: {
    backgroundColor: "#FFF1F2",
    borderWidth: 1,
    borderColor: "#FECDD3",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  dangerBtnText: { color: "#BE123C", fontSize: 14, fontWeight: "700" },
  studentNoticeBox: {
    backgroundColor: "#FEF9E7",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  studentNoticeTitle: { fontSize: 13, fontWeight: "700", color: "#92400E" },
  studentNoticeText: { fontSize: 12, lineHeight: 18, color: "#78350F" },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#16181D",
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 12,
  },
  headerSubtitle: {
    color: "#4ADE80",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  headerTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "700" },
  headerActionBtn: {
    backgroundColor: "#1B6B44",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  headerActionText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  body: { flex: 1, backgroundColor: "#F7F5F0" },
  bodyContent: { padding: 16, paddingBottom: 32 },
  skeletonBox: {
    backgroundColor: "#ECE8DF",
    borderRadius: 16,
    width: "100%",
  },
  kpiGrid: { flexDirection: "row", gap: 12 },
  kpiCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: "#E5E0D6",
  },
  kpiLabel: { fontSize: 12, fontWeight: "600", color: "#57534E" },
  kpiValue: {
    fontSize: 22,
    fontWeight: "800",
    color: "#16181D",
    marginTop: 6,
  },
  kpiHint: { fontSize: 11, color: "#78716C", marginTop: 4 },
  liveUrlBanner: {
    backgroundColor: "#143022",
    borderRadius: 18,
    padding: 18,
    gap: 8,
  },
  liveUrlLabel: {
    color: "#4ADE80",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  liveUrlText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  liveUrlActions: { flexDirection: "row", gap: 10, marginTop: 6 },
  liveUrlBtn: {
    backgroundColor: "#22C55E",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  liveUrlBtnText: { color: "#052E16", fontSize: 12, fontWeight: "800" },
  liveUrlGhostBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  liveUrlGhostText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  sectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E0D6",
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: "#16181D" },
  pageHeading: { fontSize: 18, fontWeight: "800", color: "#16181D" },
  emptyText: { fontSize: 13, color: "#57534E", lineHeight: 19 },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#F0ECE3",
    paddingTop: 10,
    gap: 10,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowTitle: { fontSize: 14, fontWeight: "700", color: "#16181D" },
  rowSub: { fontSize: 12, color: "#57534E", marginTop: 2 },
  approveBtn: {
    backgroundColor: "#1B6B44",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  approveBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  categoryBadge: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1B6B44",
    backgroundColor: "#E8F4EE",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadge: {
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  courseTitle: { fontSize: 15, fontWeight: "700", color: "#16181D" },
  coursePrice: { fontSize: 15, fontWeight: "800", color: "#1B6B44" },
  chip: {
    borderWidth: 1,
    borderColor: "#D8D3C8",
    backgroundColor: "#FAF8F5",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    marginRight: 8,
    maxWidth: 190,
  },
  chipActive: { backgroundColor: "#1B6B44", borderColor: "#1B6B44" },
  chipText: { fontSize: 12, fontWeight: "600", color: "#44403C" },
  chipTextActive: { color: "#FFFFFF" },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#16181D",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 10,
  },
  tabItemActive: { backgroundColor: "#252A30" },
  tabLabel: { fontSize: 12, fontWeight: "600", color: "#94A3B8" },
  tabLabelActive: { color: "#4ADE80", fontWeight: "700" },
});
