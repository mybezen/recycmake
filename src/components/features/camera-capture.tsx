"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, LoaderCircle, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type CameraCaptureProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCapture: (file: File) => void;
  copy: {
    title: string;
    description: string;
    permission: string;
    retry: string;
    capture: string;
    cancel: string;
  };
};

export function CameraCapture({
  open,
  onOpenChange,
  onCapture,
  copy,
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const resetTimer = window.setTimeout(() => {
      if (active) {
        setStarting(true);
        setError("");
      }
    }, 0);
    Promise.resolve()
      .then(() => {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error("Camera unavailable");
        return navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      })
      .then((stream) => {
        if (!active) return stream.getTracks().forEach((track) => track.stop());
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          return videoRef.current.play();
        }
        throw new Error("Camera preview is unavailable");
      })
      .catch(() => {
        if (active) setError(copy.permission);
      });
    return () => {
      active = false;
      window.clearTimeout(resetTimer);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [open, copy.permission]);

  const capture = () => {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      1600 / Math.max(video.videoWidth, video.videoHeight),
    );
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas
      .getContext("2d")
      ?.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        onCapture(
          new File([blob], `remake-${Date.now()}.jpg`, { type: "image/jpeg" }),
        );
        onOpenChange(false);
      },
      "image/jpeg",
      0.84,
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setStarting(true);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="camera-dialog sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        <div className="camera-stage">
          <AnimatePresence mode="wait">
            {error ? (
              <motion.div
                key="error"
                className="camera-message"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <Camera aria-hidden="true" />
                <p>{error}</p>
                <Button
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    requestAnimationFrame(() => onOpenChange(true));
                  }}
                >
                  <RotateCcw />
                  {copy.retry}
                </Button>
              </motion.div>
            ) : (
              <motion.div
                key="video"
                className="camera-frame"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  aria-label={copy.description}
                  onLoadedData={() => setStarting(false)}
                />
                {starting && (
                  <span className="camera-loading">
                    <LoaderCircle className="spin" />
                    {copy.permission}
                  </span>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {copy.cancel}
          </Button>
          <Button onClick={capture} disabled={starting || Boolean(error)}>
            <Camera />
            {copy.capture}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
