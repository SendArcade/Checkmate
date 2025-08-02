"use client";

import type React from "react";
import { useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Coins, Clock, Trophy, PlusIcon } from "lucide-react";
import { useGames } from "@/hooks/use-games";
import { useSdk } from "@/hooks/use-sdk";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { USDC } from "@/lib/common";
import { useGameWallet } from "@/hooks/use-game-wallet";

interface CreateGameDialogProps {
  onClose: () => void;
}

export default function CreateGameDialog({ onClose }: CreateGameDialogProps) {
  const { isConnected } = useGameWallet();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { refetch: refetchGames } = useGames();
  const { sdk } = useSdk();
  const router = useRouter();

  const [formData, setFormData] = useState({
    entryFee: "1",
    initialTime: "600",
    increment: "5",
    moveTimeLimit: "",
    isRated: false,
    allowDrawOffers: true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    const entryFee = Number.parseFloat(formData.entryFee);
    if (isNaN(entryFee) || entryFee < 0) {
      newErrors.entryFee = "Entry fee must be a valid positive number";
    }

    const initialTime = Number.parseInt(formData.initialTime);
    if (isNaN(initialTime) || initialTime < 60) {
      newErrors.initialTime = "Initial time must be at least 60 seconds";
    }

    const increment = Number.parseInt(formData.increment);
    if (isNaN(increment) || increment < 0) {
      newErrors.increment = "Increment must be a valid non-negative number";
    }

    if (formData.moveTimeLimit) {
      const moveTimeLimit = Number.parseInt(formData.moveTimeLimit);
      if (isNaN(moveTimeLimit) || moveTimeLimit < 1) {
        newErrors.moveTimeLimit = "Move time limit must be at least 1 second";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    if (!isConnected) {
      toast.error("Please connect your wallet to create a game.");
      return;
    }

    setLoading(true);

    const settings = {
      entryFee: Number.parseFloat(formData.entryFee),
      timeControl: {
        initialTime: Number.parseInt(formData.initialTime),
        increment: Number.parseInt(formData.increment),
        moveTimeLimit: formData.moveTimeLimit
          ? Number.parseInt(formData.moveTimeLimit)
          : null,
      },
      ratedGame: formData.isRated,
      allowDrawOffers: formData.allowDrawOffers,
    };

    try {
      const result = await sdk.createGame(settings);
      if (!result.success) {
        toast.error("Failed to create game. Please try again.");
        return;
      }
      await refetchGames();

      toast.success("Game created successfully!");
      router.push(`/game/${result.data?.gameId}`);
      setOpen(false);
    } catch (error) {
      console.error("Failed to create game:", error);
      toast.error("Failed to create game. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-lg shadow-lg transform transition hover:scale-105"
            size="lg"
          >
            <PlusIcon className="w-5 h-5 mr-2" />
            Create New Game
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px] overflow-y-scroll max-h-[90dvh]">
          <DialogHeader className="mb-4">
            <DialogTitle>Create New Game</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-6 mb-6">
              {/* Entry Fee */}
              <div className="space-y-2">
                <Label htmlFor="entryFee" className="flex items-center">
                  <Coins className="w-4 h-4 mr-2" />
                  Entry Fee ({USDC.symbol})
                </Label>
                <Input
                  id="entryFee"
                  type="number"
                  step="1"
                  min="0"
                  value={formData.entryFee}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      entryFee: e.target.value,
                    }))
                  }
                  placeholder="1 USDC"
                />
                {errors.entryFee && (
                  <p className="text-red-400 text-sm">{errors.entryFee}</p>
                )}
              </div>

              {/* Time Control */}
              <div className="space-y-4">
                <Label className="flex items-center">
                  <Clock className="w-4 h-4 mr-2" />
                  Time Control
                </Label>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="initialTime" className="text-sm">
                      Initial Time (seconds)
                    </Label>
                    <Input
                      id="initialTime"
                      type="number"
                      min="60"
                      value={formData.initialTime}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          initialTime: e.target.value,
                        }))
                      }
                    />
                    {formData.initialTime && (
                      <p className="text-xs">
                        {formatTime(Number.parseInt(formData.initialTime) || 0)}
                      </p>
                    )}
                    {errors.initialTime && (
                      <p className="text-red-400 text-sm">
                        {errors.initialTime}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="increment" className="text-sm">
                      Increment (seconds)
                    </Label>
                    <Input
                      id="increment"
                      type="number"
                      min="0"
                      value={formData.increment}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          increment: e.target.value,
                        }))
                      }
                    />
                    {errors.increment && (
                      <p className="text-red-400 text-sm">{errors.increment}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="moveTimeLimit" className="text-sm">
                    Move Time Limit (optional, seconds)
                  </Label>
                  <Input
                    id="moveTimeLimit"
                    type="number"
                    min="1"
                    value={formData.moveTimeLimit}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        moveTimeLimit: e.target.value,
                      }))
                    }
                    placeholder="No limit"
                  />
                  {errors.moveTimeLimit && (
                    <p className="text-red-400 text-sm">
                      {errors.moveTimeLimit}
                    </p>
                  )}
                </div>
              </div>

              {/* Game Type */}
              <div className="space-y-4">
                <Label className="flex items-center">
                  <Trophy className="w-4 h-4 mr-2" />
                  Game Options
                </Label>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="isRated">Rated Game</Label>
                    <Switch
                      id="isRated"
                      checked={formData.isRated}
                      onCheckedChange={(checked) =>
                        setFormData((prev) => ({ ...prev, isRated: checked }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="allowDrawOffers">Allow Draw Offers</Label>
                    <Switch
                      id="allowDrawOffers"
                      checked={formData.allowDrawOffers}
                      onCheckedChange={(checked) =>
                        setFormData((prev) => ({
                          ...prev,
                          allowDrawOffers: checked,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Preview */}
              <div className="p-4 rounded-lg border ">
                <h4 className="font-medium mb-2">Game Preview</h4>
                <div className="text-sm text-muted-foreground space-y-1">
                  <div>
                    Entry Fee:{" "}
                    <span className="text-purple-400">
                      {formData.entryFee} {USDC.symbol}
                    </span>
                  </div>
                  <div>
                    Time Control:{" "}
                    <span className="text-blue-400">
                      {formatTime(Number.parseInt(formData.initialTime) || 0)} +{" "}
                      {formData.increment}s
                    </span>
                  </div>
                  <div>
                    Type:{" "}
                    <span className="text-yellow-400">
                      {formData.isRated ? "Rated" : "Unrated"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" className="flex-1">
                  Cancel
                </Button>
              </DialogClose>
              <Button
                type="submit"
                disabled={loading}
                className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
              >
                {loading ? "Creating..." : "Create Game"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
