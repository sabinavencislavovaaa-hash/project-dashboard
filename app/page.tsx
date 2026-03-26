"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import {
  Download,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  LogOut,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { supabase } from "../lib/supabase";

type Project = {
  id: number;
  name: string;
  client: string | null;
  category: string | null;
  owner: string | null;
  start_date: string | null;
  end_date: string | null;
  planned_cost: number | null;
  actual_cost: number | null;
  progress_manual: number | null;
  status: string | null;
  priority: string | null;
  notes: string | null;
  created_at?: string | null;
};

type FormDataType = {
  name: string;
  client: string;
  category: string;
  owner: string;
  start_date: string;
  end_date: string;
  planned_cost: string;
  actual_cost: string;
  progress_manual: string;
  status: string;
  priority: string;
  notes: string;
};

const emptyForm: FormDataType = {
  name: "",
  client: "",
  category: "Поддръжка",
  owner: "",
  start_date: "",
  end_date: "",
  planned_cost: "",
  actual_cost: "",
  progress_manual: "",
  status: "Старт",
  priority: "Среден",
  notes: "",
};

const categoryOptions = [
  "Поддръжка",
  "Аварии",
  "Мод./Нови",
  "ВОД/ПОД",
  "Проектиране",
  "Друго",
];

const statusOptions = ["Старт", "В процес", "По план", "Завършен", "Забавен"];
const priorityOptions = ["Нисък", "Среден", "Висок"];

function toNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return 0;
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function formatCurrency(value: number | null | undefined) {
  return new Intl.NumberFormat("bg-BG", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(toNumber(value));
}

function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  return value;
}

function getStatusClass(status: string | null | undefined) {
  switch (status) {
    case "Старт":
      return "bg-slate-100 text-slate-700 border-slate-200";
    case "В процес":
      return "bg-amber-100 text-amber-700 border-amber-200";
    case "По план":
      return "bg-sky-100 text-sky-700 border-sky-200";
    case "Завършен":
      return "bg-green-100 text-green-700 border-green-200";
    case "Забавен":
      return "bg-red-100 text-red-700 border-red-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

function getCostPercent(
  actual: number | null | undefined,
  planned: number | null | undefined
) {
  const plannedValue = toNumber(planned);
  const actualValue = toNumber(actual);

  if (plannedValue <= 0) return 0;
  return Math.round((actualValue / plannedValue) * 100);
}

export default function Page() {
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Всички");
  const [selectedStatus, setSelectedStatus] = useState("Всички");
  const [selectedOwner, setSelectedOwner] = useState("Всички");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [formData, setFormData] = useState<FormDataType>(emptyForm);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  useEffect(() => {
    async function init() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      await fetchProjects();
      setAuthChecking(false);
    }

    void init();
  }, [router]);

  async function fetchProjects() {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("id", { ascending: false });

      if (error) {
        console.error("Fetch error:", error);
        alert(`Грешка при зареждане: ${error.message}`);
        return;
      }

      setProjects((data ?? []) as Project[]);
    } catch (error) {
      console.error("Unexpected fetch error:", error);
      alert("Възникна неочаквана грешка при зареждане.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function openNewModal() {
    setSelectedProject(null);
    setFormData(emptyForm);
    setIsModalOpen(true);
  }

  function openEditModal(project: Project) {
    setSelectedProject(project);
    setFormData({
      name: project.name || "",
      client: project.client || "",
      category: project.category || "Поддръжка",
      owner: project.owner || "",
      start_date: project.start_date || "",
      end_date: project.end_date || "",
      planned_cost: String(project.planned_cost ?? ""),
      actual_cost: String(project.actual_cost ?? ""),
      progress_manual: String(project.progress_manual ?? ""),
      status: project.status || "Старт",
      priority: project.priority || "Среден",
      notes: project.notes || "",
    });
    setIsModalOpen(true);
  }

  async function handleSave() {
    if (!formData.name.trim()) {
      alert("Името на проекта е задължително.");
      return;
    }

    const payload = {
      name: formData.name.trim(),
      client: formData.client.trim() || null,
      category: formData.category || null,
      owner: formData.owner.trim() || null,
      start_date: formData.start_date || null,
      end_date: formData.end_date || null,
      planned_cost: toNumber(formData.planned_cost),
      actual_cost: toNumber(formData.actual_cost),
      progress_manual: toNumber(formData.progress_manual),
      status: formData.status || "Старт",
      priority: formData.priority || "Среден",
      notes: formData.notes.trim() || null,
    };

    try {
      if (selectedProject) {
        const { error } = await supabase
          .from("projects")
          .update(payload)
          .eq("id", selectedProject.id);

        if (error) {
          console.error("Update error:", error);
          alert(`Грешка при редакция: ${error.message}`);
          return;
        }
      } else {
        const { error } = await supabase.from("projects").insert([payload]);

        if (error) {
          console.error("Insert error:", error);
          alert(`Грешка при запис: ${error.message}`);
          return;
        }
      }

      setIsModalOpen(false);
      setSelectedProject(null);
      setFormData(emptyForm);
      await fetchProjects();
    } catch (error) {
      console.error("Unexpected save error:", error);
      alert("Възникна неочаквана грешка при запис.");
    }
  }

  function openDeleteModal(project: Project) {
    setProjectToDelete(project);
    setDeleteModalOpen(true);
  }

  async function confirmDelete() {
    if (!projectToDelete) return;

    try {
      const { error } = await supabase
        .from("projects")
        .delete()
        .eq("id", projectToDelete.id);

      if (error) {
        console.error("Delete error:", error);
        alert(`Грешка при изтриване: ${error.message}`);
        return;
      }

      setDeleteModalOpen(false);
      setProjectToDelete(null);
      await fetchProjects();
    } catch (error) {
      console.error("Unexpected delete error:", error);
      alert("Възникна неочаквана грешка при изтриване.");
    }
  }

  async function importFromExcel(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array" });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
        defval: "",
      });

      if (!rows.length) {
        alert("Файлът е празен.");
        return;
      }

      const normalizedRows = rows.map((row, index) => {
        const item = {
          name: String(row.name ?? "").trim(),
          client: String(row.client ?? "").trim() || null,
          category: String(row.category ?? "Поддръжка").trim() || "Поддръжка",
          owner: String(row.owner ?? "").trim() || null,
          start_date: row.start_date ? String(row.start_date).trim() : null,
          end_date: row.end_date ? String(row.end_date).trim() : null,
          planned_cost: toNumber(row.planned_cost as string | number | null),
          actual_cost: toNumber(row.actual_cost as string | number | null),
          progress_manual: toNumber(
            row.progress_manual as string | number | null
          ),
          status: String(row.status ?? "Старт").trim() || "Старт",
          priority: String(row.priority ?? "Среден").trim() || "Среден",
          notes: String(row.notes ?? "").trim() || null,
        };

        if (!item.name) {
          throw new Error(`Липсва name на ред ${index + 2}`);
        }

        return item;
      });

      const { error } = await supabase.from("projects").insert(normalizedRows);

      if (error) {
        console.error("Import error:", error);
        alert(`Грешка при импорт: ${error.message}`);
        return;
      }

      alert(`Успешно импортирани ${normalizedRows.length} проекта.`);
      await fetchProjects();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Неизвестна грешка при импорт.";
      console.error("Excel import error:", error);
      alert(`Грешка при импорт: ${message}`);
    } finally {
      event.target.value = "";
    }
  }

  function exportToExcel() {
    const exportRows = filteredProjects.map((project) => ({
      name: project.name || "",
      client: project.client || "",
      category: project.category || "",
      owner: project.owner || "",
      start_date: project.start_date || "",
      end_date: project.end_date || "",
      planned_cost: toNumber(project.planned_cost),
      actual_cost: toNumber(project.actual_cost),
      progress_manual: toNumber(project.progress_manual),
      status: project.status || "",
      priority: project.priority || "",
      notes: project.notes || "",
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Projects");
    XLSX.writeFile(workbook, "projects_export.xlsx");
  }

  const ownerOptions = useMemo(() => {
    const owners = Array.from(
      new Set(projects.map((p) => p.owner).filter(Boolean))
    ) as string[];

    return ["Всички", ...owners];
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const text =
        `${project.name || ""} ${project.client || ""} ${project.status || ""} ${project.owner || ""}`.toLowerCase();

      const matchSearch = text.includes(search.toLowerCase());
      const matchCategory =
        selectedCategory === "Всички" || project.category === selectedCategory;
      const matchStatus =
        selectedStatus === "Всички" || project.status === selectedStatus;
      const matchOwner =
        selectedOwner === "Всички" || project.owner === selectedOwner;

      return matchSearch && matchCategory && matchStatus && matchOwner;
    });
  }, [projects, search, selectedCategory, selectedStatus, selectedOwner]);

  const summary = useMemo(() => {
    const totalProjects = filteredProjects.length;
    const totalPlanned = filteredProjects.reduce(
      (sum, p) => sum + toNumber(p.planned_cost),
      0
    );
    const totalActual = filteredProjects.reduce(
      (sum, p) => sum + toNumber(p.actual_cost),
      0
    );
    const avgProgress =
      totalProjects > 0
        ? Math.round(
            filteredProjects.reduce(
              (sum, p) => sum + toNumber(p.progress_manual),
              0
            ) / totalProjects
          )
        : 0;
    const riskCount = filteredProjects.filter(
      (p) => p.status === "Забавен"
    ).length;

    return {
      totalProjects,
      totalPlanned,
      totalActual,
      avgProgress,
      riskCount,
    };
  }, [filteredProjects]);

  const costChartData = [
    { name: "Planned Cost", value: summary.totalPlanned },
    { name: "Actual Cost", value: summary.totalActual },
  ];

  const categoryChartData = useMemo(() => {
    return categoryOptions.map((category) => {
      const items = filteredProjects.filter((p) => p.category === category);

      return {
        category,
        planned: items.reduce((sum, p) => sum + toNumber(p.planned_cost), 0),
        actual: items.reduce((sum, p) => sum + toNumber(p.actual_cost), 0),
      };
    });
  }, [filteredProjects]);

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4FBFC] text-[#13376B]">
        Зареждане...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4FBFC] px-6 py-8 text-[#13376B]">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="relative h-[140px] w-[420px] max-w-full">
            <Image
              src="/logo.png"
              alt="TrafficX"
              fill
              className="object-contain object-left"
              priority
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-[#A1DBDF] bg-white px-5 py-3 text-[#13376B]">
              <Upload className="h-4 w-4" />
              Импорт от Excel
              <input
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={importFromExcel}
              />
            </label>

            <button
              onClick={exportToExcel}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#A1DBDF] bg-white px-5 py-3 text-[#13376B]"
            >
              <Download className="h-4 w-4" />
              Изтегли Excel
            </button>

            <button
              onClick={openNewModal}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#60BB46] px-5 py-3 text-white"
            >
              <Plus className="h-4 w-4" />
              Нов проект
            </button>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#A1DBDF] bg-white px-5 py-3 text-[#13376B]"
            >
              <LogOut className="h-4 w-4" />
              Изход
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-[#A1DBDF] bg-white p-6 shadow-sm">
            <p className="text-lg">Проекти</p>
            <p className="mt-4 text-5xl font-semibold">{summary.totalProjects}</p>
          </div>

          <div className="rounded-3xl border border-[#A1DBDF] bg-white p-6 shadow-sm">
            <p className="text-lg">Среден % реално завършване</p>
            <p className="mt-4 text-5xl font-semibold">{summary.avgProgress}%</p>
            <p className="mt-3 text-sm text-[#4D7D8F]">
              Проекти в риск: {summary.riskCount}
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="rounded-3xl border border-[#A1DBDF] bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-2xl font-semibold">Cost overview</h2>
            <div className="h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={costChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D7EEF0" />
                  <XAxis dataKey="name" stroke="#4D7D8F" />
                  <YAxis stroke="#4D7D8F" />
                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(Number(value)),
                      "Стойност",
                    ]}
                  />
                  <Bar dataKey="value" fill="#60BB46" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-[#A1DBDF] bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-2xl font-semibold">KPI по категория</h2>
            <div className="h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D7EEF0" />
                  <XAxis dataKey="category" stroke="#4D7D8F" />
                  <YAxis stroke="#4D7D8F" />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="planned"
                    name="Planned Cost"
                    fill="#173B75"
                    radius={[8, 8, 0, 0]}
                  />
                  <Bar
                    dataKey="actual"
                    name="Actual Cost"
                    fill="#60BB46"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-3xl border border-[#A1DBDF] bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <Filter className="h-5 w-5" />
            <h2 className="text-2xl font-semibold">Филтри</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
            <div className="relative lg:col-span-1">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4D7D8F]" />
              <input
                type="text"
                placeholder="Търси проект, клиент, статус..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-2xl border border-[#A1DBDF] px-11 py-3 outline-none"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
            >
              <option>Всички</option>
              {categoryOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
            >
              <option>Всички</option>
              {statusOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <select
              value={selectedOwner}
              onChange={(e) => setSelectedOwner(e.target.value)}
              className="rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
            >
              {ownerOptions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>

          <div className="mt-4">
            <button
              onClick={() => {
                setSearch("");
                setSelectedCategory("Всички");
                setSelectedStatus("Всички");
                setSelectedOwner("Всички");
              }}
              className="rounded-2xl bg-[#173B75] px-5 py-3 text-white"
            >
              Изчисти филтрите
            </button>
          </div>
        </div>

        <div className="mt-8 rounded-3xl border border-[#A1DBDF] bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold">Проекти</h2>
              <p className="mt-1 text-[#4D7D8F]">
                По проект: cost, автоматичен % и ръчен %
              </p>
            </div>
            <div className="text-[#4D7D8F]">Показани: {filteredProjects.length}</div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-[1400px] w-full text-sm">
              <thead>
                <tr className="border-b border-[#D7EEF0] text-left text-[#4D7D8F]">
                  <th className="py-3 pr-4">Проект</th>
                  <th className="py-3 pr-4">Клиент</th>
                  <th className="py-3 pr-4">Категория</th>
                  <th className="py-3 pr-4">Отговорник</th>
                  <th className="py-3 pr-4">Planned Cost</th>
                  <th className="py-3 pr-4">Actual Cost</th>
                  <th className="py-3 pr-4">% Cost</th>
                  <th className="py-3 pr-4">% реално завършване</th>
                  <th className="py-3 pr-4">Статус</th>
                  <th className="py-3 pr-4">Приоритет</th>
                  <th className="py-3 pr-4">Срок</th>
                  <th className="py-3 pr-4">Действия</th>
                </tr>
              </thead>
              <tbody>
                {filteredProjects.map((project) => (
                  <tr key={project.id} className="border-b border-[#E9F4F5]">
                    <td className="py-4 pr-4 font-medium">{project.name}</td>
                    <td className="py-4 pr-4">{project.client || "-"}</td>
                    <td className="py-4 pr-4">{project.category || "-"}</td>
                    <td className="py-4 pr-4">{project.owner || "-"}</td>
                    <td className="py-4 pr-4">{formatCurrency(project.planned_cost)}</td>
                    <td className="py-4 pr-4">{formatCurrency(project.actual_cost)}</td>
                    <td className="py-4 pr-4">
                      {getCostPercent(project.actual_cost, project.planned_cost)}%
                    </td>
                    <td className="py-4 pr-4">{toNumber(project.progress_manual)}%</td>
                    <td className="py-4 pr-4">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs ${getStatusClass(
                          project.status
                        )}`}
                      >
                        {project.status || "-"}
                      </span>
                    </td>
                    <td className="py-4 pr-4">{project.priority || "-"}</td>
                    <td className="py-4 pr-4">{formatDate(project.end_date)}</td>
                    <td className="py-4 pr-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(project)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#A1DBDF] px-3 py-2 text-xs"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Редакция
                        </button>

                        <button
                          onClick={() => openDeleteModal(project)}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Изтрий
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && filteredProjects.length === 0 && (
                  <tr>
                    <td colSpan={12} className="py-10 text-center text-[#4D7D8F]">
                      Няма налични проекти.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#173B75]/30 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-[#A1DBDF] bg-[#F7FCFD] p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-semibold">
                  {selectedProject ? "Редакция на проект" : "Нов проект"}
                </h3>
                <p className="mt-1 text-[#4D7D8F]">
                  Попълни данните и натисни Запази.
                </p>
              </div>

              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setSelectedProject(null);
                  setFormData(emptyForm);
                }}
                className="rounded-xl border border-[#A1DBDF] bg-white p-2"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm">Име на проект</label>
                <input
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">Клиент</label>
                <input
                  value={formData.client}
                  onChange={(e) =>
                    setFormData({ ...formData, client: e.target.value })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">Категория</label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                >
                  {categoryOptions.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm">Отговорник</label>
                <input
                  value={formData.owner}
                  onChange={(e) =>
                    setFormData({ ...formData, owner: e.target.value })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">Начална дата</label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) =>
                    setFormData({ ...formData, start_date: e.target.value })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">Краен срок</label>
                <input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) =>
                    setFormData({ ...formData, end_date: e.target.value })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">Planned Cost</label>
                <input
                  type="number"
                  value={formData.planned_cost}
                  onChange={(e) =>
                    setFormData({ ...formData, planned_cost: e.target.value })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">Actual Cost</label>
                <input
                  type="number"
                  value={formData.actual_cost}
                  onChange={(e) =>
                    setFormData({ ...formData, actual_cost: e.target.value })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">% реално завършване</label>
                <input
                  type="number"
                  value={formData.progress_manual}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      progress_manual: e.target.value,
                    })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">Статус</label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                >
                  {statusOptions.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm">Приоритет</label>
                <select
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({ ...formData, priority: e.target.value })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                >
                  {priorityOptions.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm">Бележки</label>
                <textarea
                  rows={4}
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  className="w-full rounded-2xl border border-[#A1DBDF] px-4 py-3 outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setSelectedProject(null);
                  setFormData(emptyForm);
                }}
                className="rounded-2xl border border-[#A1DBDF] bg-white px-5 py-3"
              >
                Отказ
              </button>

              <button
                onClick={handleSave}
                className="rounded-2xl bg-[#60BB46] px-5 py-3 text-white"
              >
                Запази
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#173B75]/35 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#A1DBDF] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-semibold text-[#13376B]">
                  Потвърждение
                </h3>
                <p className="mt-2 leading-relaxed text-[#4D7D8F]">
                  Сигурна ли си, че искаш да изтриеш проекта
                  {projectToDelete?.name ? (
                    <span className="font-semibold text-[#13376B]">
                      {" "}
                      „{projectToDelete.name}“
                    </span>
                  ) : null}
                  ?
                </p>
                <p className="mt-2 text-sm text-red-500">
                  Това действие не може да бъде върнато обратно.
                </p>
              </div>

              <button
                onClick={() => {
                  setDeleteModalOpen(false);
                  setProjectToDelete(null);
                }}
                className="rounded-xl border border-[#A1DBDF] bg-white p-2"
              >
                <X className="h-4 w-4 text-[#13376B]" />
              </button>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  setDeleteModalOpen(false);
                  setProjectToDelete(null);
                }}
                className="rounded-2xl border border-[#A1DBDF] bg-white px-5 py-3 text-[#13376B]"
              >
                Отказ
              </button>

              <button
                onClick={confirmDelete}
                className="rounded-2xl bg-red-500 px-5 py-3 text-white transition hover:bg-red-600"
              >
                Да, изтрий
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}