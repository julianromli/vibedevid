import { Image } from "@unpic/react";
import React from "react";
import type { Testimonial } from "@/types/homepage";

export const TestimonialsColumns = (props: {
  className?: string;
  testimonials: Testimonial[];
  duration?: number;
}) => {
  // globals.css stops .animate-scroll-up under prefers-reduced-motion.
  return (
    <div className={props.className}>
      <div
        className="animate-scroll-up flex flex-col gap-6 bg-transparent pb-6 focus-within:[animation-play-state:paused] hover:[animation-play-state:paused]"
        style={{ animationDuration: `${props.duration || 10}s` }}
      >
        {["first", "second"].map((loopKey) => (
          <React.Fragment key={loopKey}>
            {props.testimonials.map(({ text, image, name, role }, index) => (
              <div
                className="shadow-primary/5 bg-background w-full max-w-xs rounded-2xl border p-8 shadow-lg"
                // biome-ignore lint/suspicious/noArrayIndexKey: id is optional and names can repeat; the index disambiguates entries in this static, duplicated marquee list
                key={`${loopKey}-${props.testimonials[index]?.id ?? name}-${index}`}
              >
                <div className="text-muted-foreground mb-4 text-sm leading-relaxed">
                  {text}
                </div>
                <div className="flex items-center gap-3">
                  <Image
                    alt={name}
                    className="h-10 w-10 rounded-full object-cover"
                    height={40}
                    loading="lazy"
                    src={image || "/placeholder.svg"}
                    width={40}
                  />
                  <div className="flex flex-col">
                    <div className="text-sm leading-5 font-semibold tracking-tight">
                      {name}
                    </div>
                    <div className="text-muted-foreground text-xs leading-5 tracking-tight">
                      {role}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
