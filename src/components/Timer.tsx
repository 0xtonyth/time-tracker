"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import { ITask } from "@/models/Task";
import { IProject } from "@/models/Project";
import { ITimeEntry } from "@/models/TimeEntry";
import {
  StartTimerInput,
  StopTimerInput,
  PauseTimerInput,
  ResumeTimerInput,
} from "@/lib/validators";

interface TimerProps {
  task?: ITask;
  project?: IProject;
  activeTimer?: ITimeEntry | null;
  onTimerStart?: () => void;
  onTimerStop?: () => void;
  currentUserId?: string;
}

export default function Timer({
  task,
  project,
  activeTimer,
  onTimerStart,
  onTimerStop,
  currentUserId,
}: TimerProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [activeTimerId, setActiveTimerId] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [lastServerTime, setLastServerTime] = useState(0);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const queryClient = useQueryClient();

  const isThisTaskActive =
    activeTimer && activeTimer.taskId === (task?._id || task?.id);

  const isCurrentUserTimer = !!(
    activeTimer &&
    currentUserId &&
    activeTimer.userId === currentUserId
  );

  const clearTimerInterval = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  const formatTime = useCallback((seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }, []);

  useEffect(() => {
    clearTimerInterval();

    if (activeTimer && isThisTaskActive && isCurrentUserTimer) {
      setIsRunning(true);
      setActiveTimerId(activeTimer._id || activeTimer.id);
      setDescription(activeTimer.description || "");

      const timerStartTime = new Date(activeTimer.startTime);
      const now = new Date();
      const totalElapsedMs = now.getTime() - timerStartTime.getTime();

      const totalPausedMs = (activeTimer.totalPausedDuration || 0) * 60 * 1000;

      let currentPauseMs = 0;
      if (activeTimer.isPaused && activeTimer.pausedAt) {
        const pauseStartTime = new Date(activeTimer.pausedAt);
        currentPauseMs = now.getTime() - pauseStartTime.getTime();
      }

      const actualElapsedSeconds = Math.floor(
        (totalElapsedMs -
          totalPausedMs -
          (activeTimer.isPaused ? currentPauseMs : 0)) /
          1000
      );

      setElapsedTime(Math.max(0, actualElapsedSeconds));
      setLastServerTime(actualElapsedSeconds);
      setIsPaused(!!activeTimer.isPaused);

      if (!activeTimer.isPaused) {
        timerIntervalRef.current = setInterval(() => {
          setElapsedTime((prev) => prev + 1);
        }, 1000);
      }
    } else {
      setIsRunning(false);
      setIsPaused(false);
      setActiveTimerId(null);
      setElapsedTime(0);
      setLastServerTime(0);
      setDescription("");
    }

    return () => clearTimerInterval();
  }, [activeTimer, isThisTaskActive, isCurrentUserTimer, clearTimerInterval]);

  const startTimerMutation = useMutation({
    mutationFn: (data: StartTimerInput) =>
      api.post("/time-entries/start-timer", data),
    onSuccess: (data: any) => {
      clearTimerInterval();
      setIsRunning(true);
      setIsPaused(false);
      setActiveTimerId(data.data.timeEntry._id || data.data.timeEntry.id);
      setElapsedTime(0);
      setLastServerTime(0);
      onTimerStart?.();

      timerIntervalRef.current = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);

      if (task) {
        api
          .put(`/tasks/${task._id || task.id}`, {
            status: "in-progress",
          })
          .catch(console.error);
      }

      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (error: any) => {
      if (error.response?.data?.error) {
        alert(error.response.data.error);
      } else {
        alert("Failed to start timer");
      }
    },
  });

  const stopTimerMutation = useMutation({
    mutationFn: (data: StopTimerInput) =>
      api.post("/time-entries/stop-timer", data),
    onSuccess: () => {
      clearTimerInterval();
      setIsRunning(false);
      setIsPaused(false);
      setActiveTimerId(null);
      setElapsedTime(0);
      setLastServerTime(0);
      setDescription("");
      onTimerStop?.();

      if (task) {
        api
          .put(`/tasks/${task._id || task.id}`, {
            status: "completed",
          })
          .catch(console.error);
      }

      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: () => {
      alert("Failed to stop timer");
    },
  });

  const pauseTimerMutation = useMutation({
    mutationFn: (data: PauseTimerInput) =>
      api.post("/time-entries/pause-timer", data),
    onSuccess: () => {
      clearTimerInterval();
      setIsPaused(true);
      setLastServerTime(elapsedTime);
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: () => {
      alert("Failed to pause timer");
    },
  });

  const resumeTimerMutation = useMutation({
    mutationFn: (data: ResumeTimerInput) =>
      api.post("/time-entries/resume-timer", data),
    onSuccess: () => {
      setIsPaused(false);
      setLastServerTime(elapsedTime);

      timerIntervalRef.current = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);

      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: () => {
      alert("Failed to resume timer");
    },
  });

  const handleStartTimer = () => {
    if (!task || !project) return;

    startTimerMutation.mutate({
      taskId: task._id || task.id,
      projectId: project._id || project.id,
      description: description.trim() || undefined,
    });
  };

  const handleStopTimer = () => {
    if (!activeTimerId) return;

    stopTimerMutation.mutate({
      timeEntryId: activeTimerId,
    });
  };

  const handlePauseTimer = () => {
    if (!activeTimerId) return;

    pauseTimerMutation.mutate({
      timeEntryId: activeTimerId,
    });
  };

  const handleResumeTimer = () => {
    if (!activeTimerId) return;

    resumeTimerMutation.mutate({
      timeEntryId: activeTimerId,
    });
  };

  if (!task || !project) {
    return null;
  }

  if (activeTimer && isCurrentUserTimer && !isThisTaskActive) {
    return (
      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <div className="mb-4">
          <h3 className="text-lg font-medium text-gray-900">Time Tracker</h3>
          <p className="text-sm text-gray-600">
            {task.title} - {project.name}
          </p>
        </div>
        <div className="py-4 text-center">
          <p className="text-sm text-gray-500">
            Another task is currently being tracked. Please stop that timer
            first.
          </p>
        </div>
      </div>
    );
  }

  if (activeTimer && !isCurrentUserTimer) {
    return (
      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <div className="mb-4">
          <h3 className="text-lg font-medium text-gray-900">Time Tracker</h3>
          <p className="text-sm text-gray-600">
            {task.title} - {project.name}
          </p>
        </div>
        <div className="py-4 text-center">
          <p className="text-sm text-gray-500">
            This task is currently being tracked by another user.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="mb-4">
        <h3 className="text-lg font-medium text-gray-900">Time Tracker</h3>
        <p className="text-sm text-gray-600">
          {task.title} - {project.name}
        </p>
      </div>

      {!isRunning || !isCurrentUserTimer ? (
        <div className="space-y-3">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What are you working on? (optional)"
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            rows={2}
          />
          <button
            onClick={handleStartTimer}
            disabled={
              startTimerMutation.isPending ||
              (!!activeTimer && !isCurrentUserTimer)
            }
            className="w-full rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
          >
            {startTimerMutation.isPending
              ? "Starting..."
              : !!activeTimer && !isCurrentUserTimer
                ? "Timer in use"
                : "Start Timer"}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-center">
            <div className="font-mono text-3xl font-bold text-blue-600">
              {formatTime(elapsedTime)}
            </div>
            <p className="text-sm text-gray-600">
              {isPaused ? "Timer paused" : "Time elapsed"}
            </p>
          </div>

          <div className="flex gap-2">
            {!isPaused ? (
              <button
                onClick={handlePauseTimer}
                disabled={pauseTimerMutation.isPending}
                className="flex-1 rounded-md bg-yellow-600 px-4 py-2 text-white hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 disabled:opacity-50"
              >
                {pauseTimerMutation.isPending ? "Pausing..." : "Pause"}
              </button>
            ) : (
              <button
                onClick={handleResumeTimer}
                disabled={resumeTimerMutation.isPending}
                className="flex-1 rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
              >
                {resumeTimerMutation.isPending ? "Resuming..." : "Resume"}
              </button>
            )}

            <button
              onClick={handleStopTimer}
              disabled={stopTimerMutation.isPending}
              className="flex-1 rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
            >
              {stopTimerMutation.isPending ? "Stopping..." : "Stop"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
