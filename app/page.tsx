
"use client";

import { useState } from "react";

const members = [
  { id: "eden", name: "陳峻廷", english: "Eden" },
  { id: "keith", name: "曹家齊", english: "Keith" },
  { id: "max", name: "徐彭臒", english: "MAX" },
  { id: "tzo", name: "李承隆", english: "Tzo" },
  { id: "vito", name: "夏浦洋", english: "Vito" }
];

const filters = ["全部", "演唱會", "簽售會", "公開活動", "其他"];

export default function Home() {
  const [selectedFilter, setSelectedFilter] = useState("全部");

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
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ["年度活動", "0"],
            ["已出席", "0"],
            ["待出席", "0"],
            ["出席率", "0%"]
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-2xl bg-white p-5 text-center shadow-sm"
            >
              <p className="text-sm text-[#91a2b5]">{label}</p>
              <p className="mt-2 text-2xl font-bold">{value}</p>
            </div>
          ))}
        </div>

        <h2 className="mb-4 mt-10 text-xl font-bold">成員名單</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {members.map((member) => (
            <div
              key={member.id}
              className="rounded-2xl bg-white p-4 text-center shadow-sm"
            >
              <p className="font-bold">{member.name}</p>
              <p className="mt-1 text-xs text-[#91a2b5]">
                {member.english}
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

        <div className="mt-5 rounded-2xl bg-white p-8 text-center shadow-sm">
          <p className="text-3xl">🪽</p>
          <p className="mt-3 font-semibold">期待下一次相遇</p>
          <p className="mt-2 text-sm text-[#91a2b5]">
            目前還沒有公開行程資料。
          </p>
        </div>
      </section>

      <footer className="py-8 text-center text-xs text-[#9aabba]">
        FEniX Annual Attendance © 2026
      </footer>
    </main>
  );
}

