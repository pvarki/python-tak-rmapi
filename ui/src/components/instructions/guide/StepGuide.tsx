import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";

import { forOs } from "./types";
import type { GuideBlock, GuidePhase, GuideStep, GuideWidget } from "./types";

import { OpenInAppButton } from "@/components/OpenInAppButton";
import { TakAwareStoreBadge } from "@/components/TakAwareStoreBadge";
import { TakxDownload } from "@/components/TakxDownload";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { ZipButton } from "@/components/ZipButton";
import { useMetadata } from "@/hooks/use-metadata";
import type { DesktopOs } from "@/lib/detectPlatform";
import { ATAK_IMPORT_LINK } from "@/lib/importLinks";

interface WidgetContext {
  os?: DesktopOs;
  packageVariant: string;
}

const WIDGETS: Record<GuideWidget, (context: WidgetContext) => ReactNode> = {
  "client-package": ({ packageVariant }) => (
    <ZipButton zipVariant={packageVariant} className="p-2" />
  ),
  "takx-download": ({ os }) => os && <TakxDownload os={os} />,
  "takaware-store": () => <TakAwareStoreBadge />,
  "takaware-open": ({ packageVariant }) => (
    <OpenInAppButton
      variant={packageVariant}
      importLink={ATAK_IMPORT_LINK}
      textKey="tabs.ios.open_takaware"
    />
  ),
};

/** Alt text is the paragraph without its markup tags. */
const plainText = (text: string) => text.replace(/<\/?[a-z]+>/g, "");

const TRANS_COMPONENTS = {
  bold: <span className="font-semibold" />,
  italic: <em />,
  code: <code className="rounded bg-muted px-2 py-1" />,
};

interface StepBodyProps extends WidgetContext {
  step: GuideStep;
}

function StepBody({ step, ...context }: StepBodyProps) {
  const { t } = useTranslation("tak");
  const { callsign } = useMetadata();
  let altKey = step.title;

  const renderBlock = (block: GuideBlock, index: number) => {
    if ("text" in block) {
      altKey = block.text;
      return (
        <p key={index}>
          <Trans
            t={t}
            i18nKey={block.text}
            values={{ callsign }}
            components={TRANS_COMPONENTS}
          />
        </p>
      );
    }
    if ("image" in block) {
      return (
        <img
          key={index}
          src={block.image}
          alt={plainText(t(block.alt ?? altKey, { callsign }))}
          className={
            block.phone ? "mx-auto w-[300px] max-w-full" : "mx-auto max-w-full"
          }
        />
      );
    }
    return <div key={index}>{WIDGETS[block.widget](context)}</div>;
  };

  return <div className="pl-4 space-y-2">{step.blocks.map(renderBlock)}</div>;
}

interface Props extends WidgetContext {
  phase: GuidePhase;
  /** Step to open; the first step when absent or not in this phase. */
  openStep?: string;
}

/** Accordion of a phase's steps; one step starts open. */
export function StepGuide({ phase, os, packageVariant, openStep }: Props) {
  const { t } = useTranslation("tak");
  const steps = forOs(phase.steps, os);
  const open = steps.some((step) => step.id === openStep)
    ? openStep
    : steps[0]?.id;

  return (
    <div className="space-y-4">
      <Accordion
        type="single"
        collapsible
        defaultValue={open}
        className="space-y-2"
      >
        {steps.map((step) => (
          <AccordionItem key={step.id} value={step.id}>
            <Card className="p-2">
              <AccordionTrigger className="px-3 py-2 text-left text-base font-semibold">
                {t(step.title)}
              </AccordionTrigger>
              <AccordionContent>
                <CardContent className="p-2 space-y-4 text-sm">
                  <StepBody
                    step={step}
                    os={os}
                    packageVariant={packageVariant}
                  />
                </CardContent>
              </AccordionContent>
            </Card>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
