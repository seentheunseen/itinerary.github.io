// Last-resort screen if something in the page throws while rendering.
import { Component, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto max-w-lg px-4 pt-24">
        <EmptyState
          icon={TriangleAlert}
          title="Something went wrong"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => location.reload()}>Reload</Button>
              <Button variant="outline" asChild>
                <a href={location.pathname.includes("/app/") ? "../" : "./"}>All trips</a>
              </Button>
            </div>
          }
        >
          Your trip data is safe in the database. Reloading usually fixes this. ({this.state.error.message})
        </EmptyState>
      </div>
    );
  }
}
