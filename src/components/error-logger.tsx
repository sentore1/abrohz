"use client";

import { useEffect } from "react";

export function ErrorLogger() {
  useEffect(() => {
    // Store the original console.error
    const originalConsoleError = console.error;

    // Override console.error to add additional logging
    console.error = function (...args) {
      // Call the original console.error
      originalConsoleError.apply(console, args);

      // Log the error with stack trace if available
      if (args[0] instanceof Error) {
        originalConsoleError("Error stack:", args[0].stack);
      }

      // You could also send errors to a logging service here
      // Example: sendToLoggingService(args);
    };

    // Restore the original console.error when the component unmounts
    return () => {
      console.error = originalConsoleError;
    };
  }, []);

  // Global error handler for uncaught errors
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      console.error("Uncaught error:", event.error);
      // Prevent default browser error handling
      event.preventDefault();
    };

    // Add event listener for uncaught errors
    window.addEventListener("error", handleError);

    // Remove event listener when component unmounts
    return () => {
      window.removeEventListener("error", handleError);
    };
  }, []);

  // Global handler for unhandled promise rejections
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error("Unhandled promise rejection:", event.reason);
      // Prevent default browser error handling
      event.preventDefault();
    };

    // Add event listener for unhandled promise rejections
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    // Remove event listener when component unmounts
    return () => {
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection,
      );
    };
  }, []);

  return null;
}
