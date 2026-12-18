
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const ADMIN_USER_ID = "7b9ebaaa-ba31-4757-89f8-20aced2b16e8";

type Member = {
  id: string;
  name: string;
  english_name: string;
};

type ScheduleEvent = {
  id: string;
  title: string;
  date: string;
  time: string | null;
  venue: string | null;
  type: string;
  member_ids: string[];
  status: string;
  is_public: boolean;
};

type Attendance = {
  event_id: string;
  attended: boolean;
};

const filters = ["全部", "演唱會", "簽售會", "公開活動", "其他"];

const emptyForm = {
  title: "",
  date: "",
  time: "",
  venue: "",
  type: "公開活動",
  status: "待確認",
  member_ids: [] as string[],
  is_public: true
};

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [selectedFilter, setSelectedFilter] = useState("全部");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const isAdmin = user?.id === ADMIN_USER_ID;

  useEffect(() => {
    if (!supabase) {
      setError("尚未設定 Supabase 連線資訊。");
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    async function loadData() {
      if (!supabase) return;

      setLoading(true);
      setError("");
setError("目前正在測試資料讀取，請稍候。");
      
      const [memberResult, eventResult] = await Promise.all([
        supabase
          .from("members")
          .select("id, name, english_name")
          .order("display_order"),

        supabase
          .from("events")
          .select("*")
          .order("date", { ascending: true })
      ]);

      if (memberResult.error || eventResult.error) {
        const err = memberResult.error || eventResult.error;

        setError(
          `讀取失敗：${err.message}\n` +
          `錯誤代碼：${err.code || "無"}\n` +
          `詳細資訊：${err.details || "無"}\n` +
          `提示：${err.hint || "無"}`
        );

        setLoading(false);
        return;
      } 
      else {
        setMembers(memberResult.data || []);
        setEvents(eventResult.data || []);
      }

      if (isAdmin) {
        const result = await supabase
          .from("attendance")
          .select("event_id, attended");

        if (result.error) {
          setError(result.error.message);
        } else {
          const records: Record<string, boolean> = {};
          (result.data as Attendance[]).forEach((item) => {
            records[item.event_id] = item.attended;
          });
          setAttendance(records);
        }
      } else {
        setAttendance({});
      }

      setLoading(false);
    }

    loadData();
  }, [user?.id]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;

    setLoginLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) setError(error.message);

    setLoginLoading(false);
  }

  async function handleLogout() {
    if (!supabase) {
  setError("Supabase 初始化失敗：請檢查環境變數。");
  return;
}
    await supabase.auth.signOut();
    setEmail("");
    setPassword("");
    setShowForm(false);
  }

  function startEdit(event: ScheduleEvent) {
    setEditingId(event.id);
    setForm({
      title: event.title,
      date: event.date,
      time: event.time || "",
      venue: event.venue || "",
      type: event.type,
      status: event.status,
      member_ids: event.member_ids || [],
      is_public: event.is_public
    });
    setShowForm(true);
  }

  function startNew() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !isAdmin) return;

    setError("");

    const payload = {
      title: form.title,
      date: form.date,
      time: form.time || null,
      venue: form.venue || null,
      type: form.type,
      status: form.status,
      member_ids: form.member_ids,
      is_public: form.is_public
    };

    const result = editingId
      ? await supabase
          .from("events")
          .update(payload)
          .eq("id", editingId)
      : await supabase
          .from("events")
          .insert(payload);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);

    const refreshed = await supabase
      .from("events")
      .select("*")
      .order("date", { ascending: true });

    if (!refreshed.error) setEvents(refreshed.data || []);
  }

  async function handleDelete(id: string) {
    if (!supabase || !isAdmin) return;
    if (!window.confirm("確定要刪除這筆行程嗎？")) return;

    const { error } = await supabase
      .from("events")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    setEvents((previous) => previous.filter((item) => item.id !== id));
    setAttendance((previous) => {
      const next = { ...previous };
      delete next[id];
      return next;
    });
  }

  async function toggleAttendance(eventId: string) {
    if (!supabase || !isAdmin) return;

    const nextValue = !attendance[eventId];

    const { error } = await supabase
      .from("attendance")
      .upsert(
        {
          event_id: eventId,
          attended: nextValue
        },
        { onConflict: "event_id" }
      );

    if (error) {
      setError(error.message);
      return;
    }

    setAttendance((previous) => ({
      ...previous,
      [eventId]: nextValue
    }));
  }

  const visibleEvents = events.filter((event) => {
    const matchesFilter =
      selectedFilter === "全部" || event.type === selectedFilter;

    return matchesFilter && (isAdmin || event.is_public);
  });

  const today = new Date().toLocaleDateString("sv-SE");

  const upcomingEvents = visibleEvents.filter(
    (event) => event.date >= today
  );

  return (
    <main className="min-h-screen bg-[#f5f8fc] text-[#34465c]">
      <header className="bg-[#dceafa] px-5 py-10 text-center">
        <p className="text-sm tracking-[0.3em] text-[#718ba8]">
          FEniX OFFICIAL SCHEDULE
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-widest">
          FEniX 年度出席
        </h1>
        <p className="mt-3 text-sm text-[#718ba8]">
          記錄每一次相遇，收藏每一份回憶。
        </p>
      </header>

      <section className="mx-auto max-w-4xl px-5 py-8">

        <div className="mb-8 rounded-2xl bg-white p-5 shadow-sm">
          {isAdmin ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-[#6385a8]">
                  🪽 管理員模式
                </p>
                <p className="mt-1 text-xs text-[#91a2b5]">
                  已登入管理帳號
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="rounded-full bg-[#eaf2fb] px-4 py-2 text-sm"
              >
                登出
              </button>
            </div>
          ) : user ? (
            <div>
              <p className="font-bold">此帳號沒有管理權限</p>
              <button
                onClick={handleLogout}
                className="mt-3 rounded-full bg-[#eaf2fb] px-4 py-2 text-sm"
              >
                登出
              </button>
            </div>
          ) : (
            <details>
              <summary className="cursor-pointer font-semibold text-[#718ba8]">
                管理員登入
              </summary>
              <form onSubmit={handleLogin} className="mt-4 space-y-3">
                <input
                  type="email"
                  required
                  placeholder="管理員 Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#dceafa] p-3"
                />
                <input
                  type="password"
                  required
                  placeholder="密碼"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#dceafa] p-3"
                />
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full rounded-xl bg-[#8baed1] p-3 text-white"
                >
                  {loginLoading ? "登入中..." : "登入"}
                </button>
              </form>
            </details>
          )}
        </div>

        {isAdmin && (
          <button
            onClick={startNew}
            className="mb-6 w-full rounded-xl bg-[#8baed1] p-4 font-semibold text-white"
          >
            ＋ 新增年度行程
          </button>
        )}

        {showForm && isAdmin && (
          <form
            onSubmit={handleSave}
            className="mb-8 space-y-4 rounded-2xl bg-white p-5 shadow-sm"
          >
            <h2 className="text-lg font-bold">
              {editingId ? "編輯行程" : "新增行程"}
            </h2>

            <input
              required
              placeholder="活動名稱"
              value={form.title}
              onChange={(e) =>
                setForm({ ...form, title: e.target.value })
              }
              className="w-full rounded-xl border p-3"
            />

            <label className="block text-sm">
              活動日期
              <input
                required
                type="date"
                value={form.date}
                onChange={(e) =>
                  setForm({ ...form, date: e.target.value })
                }
                className="mt-1 w-full rounded-xl border p-3"
              />
            </label>

            <label className="block text-sm">
              活動時間
              <input
                type="time"
                value={form.time}
                onChange={(e) =>
                  setForm({ ...form, time: e.target.value })
                }
                className="mt-1 w-full rounded-xl border p-3"
              />
            </label>

            <input
              placeholder="活動地點"
              value={form.venue}
              onChange={(e) =>
                setForm({ ...form, venue: e.target.value })
              }
              className="w-full rounded-xl border p-3"
            />

            <label className="block text-sm">
              活動分類
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value })
                }
                className="mt-1 w-full rounded-xl border p-3"
              >
                {filters.filter((item) => item !== "全部").map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              活動狀態
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value })
                }
                className="mt-1 w-full rounded-xl border p-3"
              >
                {["待確認", "已公布", "已結束", "延期", "取消"].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>

            <div>
              <p className="mb-2 text-sm font-semibold">相關成員</p>
              <div className="grid grid-cols-2 gap-2">
                {members.map((member) => (
                  <label key={member.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.member_ids.includes(member.id)}
                      onChange={(e) => {
                        const ids = e.target.checked
                          ? [...form.member_ids, member.id]
                          : form.member_ids.filter((id) => id !== member.id);
                        setForm({ ...form, member_ids: ids });
                      }}
                    />
                    {member.name}
                  </label>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_public}
                onChange={(e) =>
                  setForm({ ...form, is_public: e.target.checked })
                }
              />
              公開顯示此行程
            </label>

            <div className="flex gap-3">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#8baed1] p-3 text-white"
              >
                儲存
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl bg-[#edf1f5] px-5"
              >
                取消
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-3 gap-3">
          {[
            ["公開行程", events.filter((e) => e.is_public).length],
            ["未來行程", upcomingEvents.length],
            ["成員人數", members.length]
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-2xl bg-white p-4 text-center shadow-sm">
              <p className="text-xs text-[#91a2b5]">{label}</p>
              <p className="mt-2 text-2xl font-bold">{value}</p>
            </div>
          ))}
        </div>

        <h2 className="mb-4 mt-10 text-xl font-bold">成員名單</h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {members.map((member) => (
            <div key={member.id} className="rounded-2xl bg-white p-4 text-center shadow-sm">
              <p className="font-bold">{member.name}</p>
              <p className="mt-1 text-xs text-[#91a2b5]">
                {member.english_name}
              </p>
            </div>
          ))}
        </div>

        <h2 className="mb-4 mt-10 text-xl font-bold">年度行程</h2>

        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setSelectedFilter(filter)}
              className={`rounded-full px-4 py-2 text-sm ${
                selectedFilter === filter
                  ? "bg-[#8baed1] text-white"
                  : "bg-white text-[#718ba8]"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="py-10 text-center text-[#91a2b5]">
            正在讀取行程...
          </p>
        ) : error ? (
          <div className="mt-5 rounded-2xl bg-white p-5 text-sm text-red-500">
            {error}
          </div>
        ) : visibleEvents.length === 0 ? (
          <div className="mt-5 rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="text-3xl">🪽</p>
            <p className="mt-3 font-semibold">期待下一次相遇</p>
            <p className="mt-2 text-sm text-[#91a2b5]">
              目前沒有這個分類的公開行程。
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {visibleEvents.map((event) => (
              <article key={event.id} className="rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[#eaf2fb] px-3 py-1 text-xs text-[#718ba8]">
                    {event.type}
                  </span>
                  <span className="text-xs text-[#91a2b5]">
                    {event.status}
                  </span>
                </div>

                <h3 className="mt-3 font-bold">{event.title}</h3>

                <p className="mt-2 text-sm text-[#718ba8]">
                  📅 {event.date}
                  {event.time ? ` · ${event.time}` : ""}
                </p>

                {event.venue && (
                  <p className="mt-1 text-sm text-[#718ba8]">
                    📍 {event.venue}
                  </p>
                )}

                {event.member_ids?.length > 0 && (
                  <p className="mt-2 text-xs text-[#91a2b5]">
                    成員：{members
                      .filter((m) => event.member_ids.includes(m.id))
                      .map((m) => m.name)
                      .join("、")}
                  </p>
                )}

                {isAdmin && (
                  <div className="mt-4 border-t border-[#edf1f5] pt-3">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={!!attendance[event.id]}
                        onChange={() => toggleAttendance(event.id)}
                      />
                      已出席
                    </label>

                    <div className="mt-3 flex gap-3">
                      <button
                        onClick={() => startEdit(event)}
                        className="rounded-lg bg-[#eaf2fb] px-4 py-2 text-sm"
                      >
                        編輯
                      </button>
                      <button
                        onClick={() => handleDelete(event.id)}
                        className="rounded-lg bg-[#fff0f0] px-4 py-2 text-sm text-red-500"
                      >
                        刪除
                      </button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="py-8 text-center text-xs text-[#9aabba]">
        FEniX Annual Attendance © 2026
      </footer>
    </main>
  );
}
