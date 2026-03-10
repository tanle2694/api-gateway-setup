import { WebTracerProvider } from '@opentelemetry/sdk-trace-web'
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base'
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http'
import { XMLHttpRequestInstrumentation } from '@opentelemetry/instrumentation-xml-http-request'
import { registerInstrumentations } from '@opentelemetry/instrumentation'
import { Resource } from '@opentelemetry/resources'

const exporter = new OTLPTraceExporter({
  url: '/v1/traces', // proxied by Vite dev server → http://localhost:4318/v1/traces
})

const provider = new WebTracerProvider({
  resource: new Resource({ 'service.name': 'frontend-service' }),
})

provider.addSpanProcessor(new BatchSpanProcessor(exporter))
provider.register()

registerInstrumentations({
  instrumentations: [
    new XMLHttpRequestInstrumentation({
      // /api/* is same-origin via Vite proxy — headers propagate automatically
      // list any other origins the app talks to directly
      propagateTraceHeaderCorsUrls: [],
    }),
  ],
})
