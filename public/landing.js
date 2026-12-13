class WorkflowTimeline {
    constructor(timeline) {
        this.timeline = timeline;
        this.steps = [...timeline.querySelectorAll('.workflow-step')];
        this.numbers = this.steps.map(step => step.querySelector('.workflow-number'));
        this.centers = [];
        this.current = this.steps.findIndex(step => step.hasAttribute('aria-current'));
        this.frame = 0;
        this.requestUpdate = () => {
            if (this.frame)
                return;
            this.frame = requestAnimationFrame(() => {
                this.frame = 0;
                this.update();
            });
        };
        new ResizeObserver(() => this.measure()).observe(timeline);
        addEventListener('scroll', this.requestUpdate, { passive: true });
        addEventListener('resize', this.requestUpdate);
        this.measure();
    }
    measure() {
        const top = this.timeline.getBoundingClientRect().top;
        this.centers = this.numbers.map(number => {
            const bounds = number.getBoundingClientRect();
            return bounds.top - top + bounds.height / 2;
        });
        this.timeline.style.setProperty('--rail-length', `${this.centers.at(-1) - this.centers[0]}px`);
        this.timeline.dataset.motionReady = '';
        this.update();
    }
    update() {
        const readingLine = innerHeight * .56 - this.timeline.getBoundingClientRect().top;
        const index = Math.max(0, this.centers.findLastIndex(center => center <= readingLine));
        this.timeline.style.setProperty('--marker-y', `${this.centers[index] - this.centers[0]}px`);
        if (index === this.current)
            return;
        this.steps[this.current]?.removeAttribute('aria-current');
        this.steps[index].setAttribute('aria-current', 'step');
        this.current = index;
    }
}
new WorkflowTimeline(document.querySelector('#workflow'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const entrances = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
        if (!isIntersecting)
            continue;
        entrances.unobserve(target);
        if (!reducedMotion.matches)
            target.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.68,.3,1)' });
    }
}, { threshold: .16 });
document.querySelectorAll('[data-reveal]').forEach(section => entrances.observe(section));
