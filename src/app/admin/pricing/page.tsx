"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RefreshCw, CheckCircle } from "lucide-react";

export default function PricingManagementPage() {
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");

  const handleRefresh = async () => {
    setRefreshing(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/pricing/refresh", {
        method: "POST",
      });

      const data = await response.json();

      if (data.success) {
        setMessage("Pricing refreshed successfully from Polar!");
      } else {
        setMessage("Failed to refresh pricing. Check console for details.");
      }
    } catch (error) {
      console.error("Error refreshing pricing:", error);
      setMessage("Error refreshing pricing. Please try again.");
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>Pricing Management</CardTitle>
          <CardDescription>
            Refresh pricing and features from Polar.sh
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 mb-2">How it works</h3>
            <ul className="text-sm text-blue-800 space-y-2">
              <li>• Pricing is automatically cached for 5 minutes</li>
              <li>• Changes in Polar will reflect on the pricing page within 5 minutes</li>
              <li>• Use the refresh button below to force an immediate update</li>
              <li>• If Polar is unavailable, fallback pricing is used automatically</li>
            </ul>
          </div>

          <div>
            <Button
              onClick={handleRefresh}
              disabled={refreshing}
              className="w-full"
              size="lg"
            >
              {refreshing ? (
                <>
                  <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
                  Refreshing...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-5 w-5" />
                  Refresh Pricing from Polar
                </>
              )}
            </Button>
          </div>

          {message && (
            <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <p className="text-sm text-green-800">{message}</p>
            </div>
          )}

          <div className="border-t pt-6">
            <h3 className="font-semibold mb-3">Configuration</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Polar Organization ID:</span>
                <span className="font-mono">
                  {process.env.NEXT_PUBLIC_POLAR_ORG_ID || "Not configured"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Cache Duration:</span>
                <span>5 minutes</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Fallback Mode:</span>
                <span className="text-green-600">Enabled</span>
              </div>
            </div>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h3 className="font-semibold text-yellow-900 mb-2">
              Managing Features in Polar
            </h3>
            <p className="text-sm text-yellow-800 mb-3">
              To update features displayed on the pricing page:
            </p>
            <ol className="text-sm text-yellow-800 space-y-2 list-decimal list-inside">
              <li>Log in to your Polar.sh dashboard</li>
              <li>Navigate to Products</li>
              <li>Edit each product and add/remove benefits</li>
              <li>Benefits will automatically appear as features on the pricing page</li>
              <li>Click the refresh button above to see changes immediately</li>
            </ol>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
