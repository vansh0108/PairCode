import { useEffect, useState } from "react";
import api from "../lib/api";

const LEADERBOARD_REFRESH_MS = 5000;

function useLeaderboard(enabled = true) {
  const [leaderboard, setLeaderboard] = useState([]);
  const [isLoading, setIsLoading] = useState(Boolean(enabled));
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    let isMounted = true;

    const loadLeaderboard = async (showLoadingState = false) => {
      if (!isMounted) {
        return;
      }

      if (showLoadingState) {
        setIsLoading(true);
      }

      try {
        const response = await api.get("/leaderboard");

        if (!isMounted) {
          return;
        }

        setLeaderboard(response.data.leaderboard ?? []);
        setErrorMessage("");
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setErrorMessage(error.response?.data?.message ?? "Unable to load leaderboard.");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadLeaderboard(true);
    const intervalId = window.setInterval(() => {
      void loadLeaderboard(false);
    }, LEADERBOARD_REFRESH_MS);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [enabled]);

  return {
    leaderboard,
    isLoading,
    errorMessage
  };
}

export default useLeaderboard;
