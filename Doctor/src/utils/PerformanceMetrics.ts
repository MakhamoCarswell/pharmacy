class PerformanceMetrics {
  private static instance: PerformanceMetrics;
  private constructor() {}

  public static getInstance(): PerformanceMetrics {
    if (!PerformanceMetrics.instance) {
      PerformanceMetrics.instance = new PerformanceMetrics();
    }
    return PerformanceMetrics.instance;
  }

  public static trackNavigation(path: string): void {
    const timing = window.performance.now();
    const metric = {
      path,
      timing,
      timestamp: new Date().toISOString(),
    };

    if (import.meta.env.DEV) {
      console.log('Navigation metric:', metric);
    }

    // In production, send to analytics
    if (import.meta.env.PROD) {
      // Example: sendToAnalytics(metric);
    }
  }

  public static trackComponentRender(componentName: string, renderTime: number): void {
    if (renderTime > 100) { // Only log if render takes more than 100ms
      const metric = {
        componentName,
        renderTime,
        timestamp: new Date().toISOString(),
      };

      if (import.meta.env.DEV) {
        console.log('Render performance:', metric);
      }
    }
  }
}

export default PerformanceMetrics;