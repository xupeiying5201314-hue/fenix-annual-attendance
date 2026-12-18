
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Member = {
  id: string;
  name: string;
  english_name: string;
};

type Event = {
  id: string;
  title: string;
  date: string;
  time: string | null;
  venue: string | null;
  type: string;
  member_ids: string[];
  status: string;
};

const filters = ["全部", "演唱會", "簽售會", "公開活動", "其他"];

export default function Home() {
  const [members, setMembers] = useState<Member[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedFilter, setSelectedFilter] = useState("全部");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      if (!supabase) {
        setError("尚未設定 Supabase 連線資訊。");
        setLoading(false);
        return;
      }

      const [memberResult, eventResult] = await Promise.all([
        supabase
          .from("members")
          .select("id, name, english_name")
          .order("display_order"),

        supabase
          .from("events")
          .select("*")
          .eq("is_public", true)
          .order("date", { ascending: true })
      ]);

      if (memberResult.error || eventResult.error) {
        setError(
          memberResult.error?.message ||
          eventResult.error?.message ||
          "讀取資料失敗。"
        );
      } else {
        setMembers(memberResult.data || []);
        setEvents(eventResult.data || []);
      }

      setLoading(false);
    }

    loadData();
  }, []);

  const filteredEvents =
    selectedFilter === "全部"
      ? events
      : events.filter((event) => event.type === selectedFilter);

  const today = new Date().toLocaleDateString("sv-SE");

  const upcomingEvents = events.filter(
    (event) => event.date >= today
  );

  return (
    <main className="min-h-screen bg-[#f5f8fc] text-[#34465c]">
      <header className="bg-[#dceafa] px-6 py-10 text-center">
        <p className="text-sm tracking-[0.3em] text-[#718ba8]">
          FEniX OFFICIAL SCHEDULE
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-widest">
          FEniX 年度出席
        </h1>
        <p className="mt-3 text-sm text-[#718ba8]">
          記錄每一次相遇，收藏每一份回憶。
        </p>
      </header>

      <section className="mx-auto max-w-4xl px-5 py-8">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[
            ["公開活動", events.length],
            ["未來行程", upcomingEvents.length],
            ["成員人數", members.length]
          ].map(([label, value]) => (
            <div
              key={String(label)}
              className="rounded-2xl bg-white p-5 text-center shadow-sm"
            >
              <p className="text-sm text-[#91a2b5]">{label}</p>
              <p className="mt-2 text-2xl font-bold">{value}</p>
            </div>
          ))}
        </div>

        <h2 className="mb-4 mt-10 text-xl font-bold">成員名單</h2>

        {loading ? (
          <p className="py-6 text-center text-[#91a2b5]">
            正在讀取成員資料...
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {members.map((member) => (
              <div
                key={member.id}
                className="rounded-2xl bg-white p-4 text-center shadow-sm"
              >
                <p className="font-bold">{member.name}</p>
                <p className="mt-1 text-xs text-[#91a2b5]">
                  {member.english_name}
                </p>
              </div>
            ))}
          </div>
        )}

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
          <div className="mt-5 rounded-2xl bg-white p-6 text-center">
            <p className="font-semibold text-red-500">
              資料讀取失敗
            </p>
            <p className="mt-2 break-words text-sm text-[#91a2b5]">
              {error}
            </p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="mt-5 rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="text-3xl">🪽</p>
            <p className="mt-3 font-semibold">期待下一次相遇</p>
            <p className="mt-2 text-sm text-[#91a2b5]">
              目前沒有這個分類的公開行程。
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {filteredEvents.map((event) => (
              <article
                key={event.id}
                className="rounded-2xl bg-white p-5 shadow-sm"
              >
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
