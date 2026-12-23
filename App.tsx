import { useEffect, useState } from "react";
import { SafeAreaView, Text, View, FlatList, StyleSheet } from "react-native";
import { api } from "./src/services/api";

interface Course {
  _id: string;
  title: string;
  slug: string;
}

export default function App() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [statusText, setStatusText] = useState("Loading...");

  useEffect(() => {
    api
      .get<{ data?: Course[] }>("/courses")
      .then((res) => {
        setCourses(res.data?.data ?? []);
        setStatusText("API Connected");
      })
      .catch(() => setStatusText("API offline (deploy/DB pending)"));
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>Shikhai BD</Text>
      <Text style={styles.status}>{statusText}</Text>
      <FlatList
        data={courses}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.title}>{item.title}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No courses yet.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#0f172a" },
  heading: { fontSize: 24, fontWeight: "700", color: "#fff" },
  status: { marginTop: 4, marginBottom: 16, color: "#94a3b8" },
  card: { padding: 14, borderRadius: 10, backgroundColor: "#1e293b", marginBottom: 10 },
  title: { color: "#f8fafc", fontSize: 16, fontWeight: "600" },
  empty: { color: "#64748b", marginTop: 12 },
});