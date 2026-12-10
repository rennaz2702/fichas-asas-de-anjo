import { datadogRum } from "@datadog/browser-rum";
import { BrowserAgent } from "@newrelic/browser-agent/loaders/browser-agent";
import { type Span, trace } from "@opentelemetry/api";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { BatchSpanProcessor, WebTracerProvider } from "@opentelemetry/sdk-trace-web";
import * as Sentry from "@sentry/react";

let initialized = false;
const TRACER_NAME = "fichas-asas-de-anjo-web";

export function initObservability(): void {
  if (initialized) return;
  initialized = true;

  const env = import.meta.env;

  // 1. Sentry (Error Tracking + Tracing)
  const sentryDsn = env.VITE_SENTRY_DSN as string | undefined;
  if (sentryDsn?.trim()) {
    Sentry.init({
      dsn: sentryDsn.trim(),
      release: "fichas-asas-de-anjo@2.0.0",
      environment: env.MODE,
      integrations: [Sentry.browserTracingIntegration()],
      tracesSampleRate: 0.25,
    });
  }

  // 2. Datadog RUM (inputs mascarados por privacidade)
  const ddAppId = env.VITE_DD_APPLICATION_ID as string | undefined;
  const ddClientToken = env.VITE_DD_CLIENT_TOKEN as string | undefined;
  if (ddAppId?.trim() && ddClientToken?.trim()) {
    datadogRum.init({
      applicationId: ddAppId.trim(),
      clientToken: ddClientToken.trim(),
      site: (env.VITE_DD_SITE as string | undefined)?.trim() || "datadoghq.com",
      service: "fichas-asas-de-anjo",
      env: env.MODE,
      version: "2.0.0",
      sessionSampleRate: 100,
      sessionReplaySampleRate: 20,
      defaultPrivacyLevel: "mask-user-input",
      trackUserInteractions: true,
      trackResources: true,
      trackLongTasks: true,
    });
  }

  // 3. New Relic Browser Agent
  const nrAccountId = env.VITE_NEW_RELIC_ACCOUNT_ID as string | undefined;
  const nrLicenseKey = env.VITE_NEW_RELIC_LICENSE_KEY as string | undefined;
  const nrAppId = env.VITE_NEW_RELIC_APP_ID as string | undefined;
  if (nrAccountId?.trim() && nrLicenseKey?.trim() && nrAppId?.trim()) {
    try {
      new BrowserAgent({
        info: {
          applicationID: nrAppId.trim(),
          licenseKey: nrLicenseKey.trim(),
          sa: 1,
        },
        loader_config: {
          accountID: nrAccountId.trim(),
          applicationID: nrAppId.trim(),
          licenseKey: nrLicenseKey.trim(),
        },
        init: {},
      });
    } catch {
      // ignore invalid runtime config
    }
  }

  // 4. OpenTelemetry Web Tracer (BatchSpanProcessor OTLP HTTP)
  const otelEndpoint = env.VITE_OTEL_ENDPOINT as string | undefined;
  if (otelEndpoint?.trim()) {
    const exporter = new OTLPTraceExporter({
      url: otelEndpoint.trim(),
    });
    const provider = new WebTracerProvider({
      spanProcessors: [new BatchSpanProcessor(exporter)],
    });
    provider.register();
  }
}

export async function traceAction<T>(name: string, fn: (span: Span) => Promise<T>): Promise<T> {
  const tracer = trace.getTracer(TRACER_NAME);
  return tracer.startActiveSpan(name, async (span) => {
    try {
      const result = await fn(span);
      return result;
    } catch (err) {
      if (err instanceof Error) {
        span.recordException(err);
        if ((import.meta.env.VITE_SENTRY_DSN as string | undefined)?.trim()) {
          Sentry.captureException(err);
        }
      }
      throw err;
    } finally {
      span.end();
    }
  });
}

export const ObservabilityErrorBoundary = Sentry.ErrorBoundary;
