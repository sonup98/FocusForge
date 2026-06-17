/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "./AppContext";
import { Plus, Check, Trash2, FolderPlus, BookOpen, AlertCircle, Sparkles, Book, Save, CheckSquare, X } from "lucide-react";
import { synth } from "../utils";

export default function StudyPlanner() {
  const { subjects, addSubject, updateSubject, deleteSubject } = useApp();

  const [newSubName, setNewSubName] = useState("");
  const [newSubColor, setNewSubColor] = useState("#4DA8FF");
  const [showAddForm, setShowAddForm] = useState(false);

  // Active highlighted subject
  const [activeSubId, setActiveSubId] = useState<string | null>(null);

  // Task creation states
  const [taskText, setTaskText] = useState("");
  const [subjectNotes, setSubjectNotes] = useState("");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [confirmDeleteSubId, setConfirmDeleteSubId] = useState<string | null>(null);

  const selectedSub = subjects.find((s) => s.id === activeSubId);

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    synth.playTick();
    if (!newSubName.trim()) return;

    try {
      await addSubject(newSubName, newSubColor, "");
      setNewSubName("");
      setShowAddForm(false);
      synth.playAchievement();
    } catch (e) {}
  };

  const handleDeleteSubject = async (id: string) => {
    synth.playTick();
    if (confirm("Are you sure you want to delete this subject? This action cannot be undone.")) {
      try {
        await deleteSubject(id);
        if (activeSubId === id) {
          setActiveSubId(null);
        }
      } catch (e) {}
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    synth.playTick();
    if (!selectedSub || !taskText.trim()) return;

    const newTask = {
      id: "task_" + Math.random().toString(36).substr(2, 9),
      title: taskText,
      completed: false,
    };

    const updatedTasks = [...(selectedSub.tasks || []), newTask];
    await updateSubject(selectedSub.id, updatedTasks, selectedSub.notes);
    setTaskText("");
    synth.playTick();
  };

  const handleToggleTask = async (taskId: string) => {
    synth.playTick();
    if (!selectedSub) return;

    const updatedTasks = (selectedSub.tasks || []).map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );

    // If completed is toggled, play sound
    const wasCompleted = selectedSub.tasks?.find(t => t.id === taskId)?.completed;
    if (!wasCompleted) synth.playAchievement();

    await updateSubject(selectedSub.id, updatedTasks, selectedSub.notes);
  };

  const handleSaveNotes = async () => {
    synth.playTick();
    if (!selectedSub) return;

    setSaveStatus("saving");
    try {
      await updateSubject(selectedSub.id, selectedSub.tasks || [], subjectNotes);
      setSaveStatus("success");
      setTimeout(() => setSaveStatus("idle"), 3000);
    } catch (e) {
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    }
  };

  const handleSelectSubject = (id: string, notes: string) => {
    synth.playTick();
    setActiveSubId(id);
    setSubjectNotes(notes || "");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      
      {/* Left side: Subjects overview (Cols 4) */}
      <div className="lg:col-span-4 space-y-4 text-left">
        <div className="flex justify-between items-center pb-2 border-b border-white/5">
          <h3 className="text-xs uppercase tracking-wider font-mono text-slate-400">Your Subjects</h3>
          <button
            onClick={() => { synth.playTick(); setShowAddForm(!showAddForm); }}
            className="p-1 px-2.5 rounded bg-brand-blue/10 hover:bg-brand-blue/20 text-brand-blue font-mono font-bold text-[10px] uppercase transition-all"
          >
            {showAddForm ? "Cancel" : "+ Add Subject"}
          </button>
        </div>

        {/* Add Subject Slide Panel */}
        {showAddForm && (
          <form onSubmit={handleCreateSubject} className="p-4 rounded-xl bg-white/[0.01] border border-white/5 space-y-3.5">
            <div>
              <label className="block text-[9px] font-mono text-slate-400 uppercase tracking-widest mb-1">Subject Name</label>
              <input
                type="text"
                required
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                className="w-full px-3 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-xs text-white focus:border-brand-blue outline-none placeholder:text-slate-600 transition-all"
                placeholder="e.g. Mathematics"
              />
            </div>

            <div>
              <label className="block text-[9px] font-mono text-slate-400 uppercase tracking-widest mb-1.5">Color</label>
              <div className="flex space-x-2.5">
                {["#4DA8FF", "#8B5CF6", "#22D3EE", "#A3E635", "#F43F5E"].map((color) => (
                   <button
                    key={color}
                    type="button"
                    onClick={() => { synth.playTick(); setNewSubColor(color); }}
                    className={`w-6 h-6 rounded-full border transition-transform ${
                      newSubColor === color ? "scale-110 border-white" : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-brand-blue rounded-lg text-[10px] font-bold uppercase tracking-wider text-white hover:opacity-90 transition-all"
            >
              Add Subject
            </button>
          </form>
        )}

        {/* Subjects list rows */}
        <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
          {subjects.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-white/5 text-center text-xs text-slate-500">
              <BookOpen className="w-6 h-6 mx-auto mb-2 text-slate-700" />
              <p>Create subjects to keep track of your tasks and study list.</p>
            </div>
          ) : (
            subjects.map((sub) => {
              const totalTasks = sub.tasks?.length || 0;
              const finishedTasks = sub.tasks?.filter((t) => t.completed).length || 0;
              const percent = totalTasks > 0 ? Math.round((finishedTasks / totalTasks) * 100) : 0;
              const isActive = sub.id === activeSubId;

              return (
                <div
                  key={sub.id}
                  onClick={() => handleSelectSubject(sub.id, sub.notes || "")}
                  className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                    isActive
                      ? "bg-brand-dark border-brand-blue/35 shadow-lg"
                      : "bg-white/[0.005] border-white/5 hover:border-white/10"
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sub.color }} />
                      <h4 className="text-xs font-bold text-white truncate max-w-[130px]">{sub.name}</h4>
                    </div>
                    
                    {confirmDeleteSubId === sub.id ? (
                      <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            try {
                              await deleteSubject(sub.id);
                              if (activeSubId === sub.id) {
                                setActiveSubId(null);
                              }
                            } catch (error) {}
                            setConfirmDeleteSubId(null);
                          }}
                          className="w-5 h-5 rounded bg-red-600 hover:bg-red-500 text-white flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-lg"
                          title="Confirm Delete"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteSubId(null);
                          }}
                          className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-lg"
                          title="Cancel"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          setConfirmDeleteSubId(sub.id); 
                        }}
                        className="w-6 h-6 rounded flex items-center justify-center hover:bg-rose-500/10 text-slate-600 hover:text-rose-400 transition-all cursor-pointer"
                        title="Delete Subject"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Tasks completion percentage indicators */}
                  <div className="space-y-1 mt-3">
                    <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono uppercase">
                      <span>{finishedTasks}/{totalTasks} tasks</span>
                      <span>{percent}% done</span>
                    </div>
                    <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ backgroundColor: sub.color, width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right side: Active Subject checklist and note pad (Cols 8) */}
      <div className="lg:col-span-8">
        {!selectedSub ? (
          <div className="glass-panel rounded-2xl p-8 text-center py-24 flex flex-col items-center justify-center">
            <Book className="w-10 h-10 text-slate-700 mb-3 animate-float-slow" />
            <h3 className="font-display font-semibold text-sm text-white">No Subject Selected</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              Please select a subject from the list to manage tasks and notes.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Checklist Box */}
            <div className="glass-panel rounded-2xl p-6 text-left">
              <div className="flex justify-between items-center pb-3 border-b border-white/5 mb-4">
                <div className="flex items-center space-x-2">
                  <CheckSquare className="w-4.5 h-4.5 text-brand-cyan" />
                  <span className="text-xs font-bold uppercase tracking-wider text-white">Task Checklist: {selectedSub.name}</span>
                </div>
                <span className="text-[10px] font-mono text-slate-500">Add checklist tasks</span>
              </div>

              {/* Task adding line */}
              <form onSubmit={handleAddTask} className="flex space-x-2 mb-4">
                <input
                  type="text"
                  required
                  value={taskText}
                  onChange={(e) => setTaskText(e.target.value)}
                  className="flex-1 px-3 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-xs text-white outline-none focus:border-brand-blue placeholder:text-slate-600 transition-all"
                  placeholder="Add a task (e.g., read chapter 1)"
                />
                <button
                  type="submit"
                  className="px-4 bg-brand-blue text-xs font-bold text-white rounded-xl hover:opacity-90 transition-all flex items-center space-x-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </form>

              {/* Task list checkable buttons */}
              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {!selectedSub.tasks || selectedSub.tasks.length === 0 ? (
                  <div className="text-center py-6 text-slate-600 text-xs">
                    Your checklist is clean. Add tasks above to start tracking.
                  </div>
                ) : (
                  selectedSub.tasks.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => handleToggleTask(task.id)}
                      className="flex items-center space-x-3 p-3.5 rounded-xl bg-white/[0.005] hover:bg-white/[0.015] border border-white/5 cursor-pointer transition-all"
                    >
                      <div className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-all ${
                        task.completed
                          ? "bg-brand-cyan border-brand-cyan text-brand-bg font-bold"
                          : "border-white/20 text-transparent"
                      }`}>
                        <Check className="w-3.5 h-3.5" />
                      </div>
                      <span className={`text-xs text-left ${task.completed ? "line-through text-slate-500 font-medium" : "text-slate-200"}`}>
                        {task.title}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Markdown/Notion Text Pad */}
            <div className="glass-panel rounded-2xl p-6 text-left">
              <div className="flex justify-between items-center pb-2 border-b border-white/5 mb-4">
                <h4 className="text-xs font-mono text-slate-400 uppercase tracking-widest">Subject Notes</h4>
                <div className="flex items-center space-x-3">
                  {saveStatus === "saving" && (
                    <span className="text-[10px] text-brand-purple font-mono font-bold animate-pulse uppercase">Saving to Firebase...</span>
                  )}
                  {saveStatus === "success" && (
                    <span className="text-[10px] text-green-400 font-mono font-bold uppercase flex items-center space-x-1">
                      <span>✓ Saved!</span>
                    </span>
                  )}
                  {saveStatus === "error" && (
                    <span className="text-[10px] text-red-500 font-mono font-bold uppercase">Error saving</span>
                  )}
                  <button
                    onClick={handleSaveNotes}
                    className="px-3.5 py-1.5 bg-brand-purple hover:bg-brand-purple/90 text-white font-mono text-[10px] font-bold uppercase rounded-lg transition-all flex items-center space-x-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Notes</span>
                  </button>
                </div>
              </div>

              <textarea
                value={subjectNotes}
                onChange={(e) => setSubjectNotes(e.target.value)}
                className="w-full h-40 p-4 bg-brand-bg/50 border border-white/5 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-purple placeholder:text-slate-600 transition-all font-mono leading-relaxed"
                placeholder="Write your study notes or lesson summaries here... These will be saved automatically."
              />
            </div>

          </div>
        )}
      </div>

    </div>
  );
}
