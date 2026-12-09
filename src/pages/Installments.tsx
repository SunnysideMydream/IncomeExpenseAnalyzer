// Product/price card.tsx becomes a purchase plan; the wishlist heart pins real plans.
import { Fragment, useState } from "react";
import { motion } from "motion/react";
import { Calendar, Check, Heart, Plus, ShoppingBag, Timer } from "lucide-react";
import { useApp } from "../context";
import { baht2, nextMonth, planProgress, safeColor } from "../lib/finance";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Segmented } from "../components/ui/segmented";
import { PlanArtwork } from "../components/PlanArtwork";
import type { Plan } from "../types";

const statuses = [
  { value: "Ongoing", label: "Ongoing" },
  { value: "Plan", label: "Planned" },
  { value: "Completed", label: "Completed" },
] as const;
type PlanFilter = "all" | (typeof statuses)[number]["value"];
const filters = [{ value: "all", label: "All" }, ...statuses] satisfies {
  value: PlanFilter;
  label: string;
}[];
const fallbackColors = ["#9b8cdb", "#78a8a1", "#d49c77"];

function statusOrder(status: string) {
  const index = statuses.findIndex(({ value }) => value === status);
  return index < 0 ? statuses.length : index;
}

export default function Installments() {
  const { model, state, store, open, notify, calm } = useApp();
  const [filter, setFilter] = useState<PlanFilter>("all");
  const [newPlanId, setNewPlanId] = useState("");
  const pins = new Set(state.workspace.pinnedPlans || []);
  const plans = model.plans.filter((plan) => plan.name);
  const active = plans.filter((plan) => plan.status === "Ongoing");
  const commitment = active.reduce((sum, plan) => sum + plan.monthly, 0);
  const visible = plans
    .map((plan, index) => ({
      plan,
      group: statusOrder(plan.status),
      fallback: fallbackColors[index % fallbackColors.length],
    }))
    .filter(({ plan }) => filter === "all" || plan.status === filter)
    .reverse()
    .sort(
      (a, b) =>
        a.group - b.group ||
        Number(b.plan.id === newPlanId) - Number(a.plan.id === newPlanId) ||
        Number(pins.has(b.plan.id)) - Number(pins.has(a.plan.id)),
    );

  function showNewPlan(plan: Plan) {
    const status = statuses[statusOrder(plan.status)]?.value ?? "all";
    setNewPlanId(plan.id);
    setFilter((current) =>
      current === "all" && status === "Ongoing" ? "all" : status,
    );
  }

  return (
    <>
      <div className="toolbar" data-page-enter="controls">
        <div>
          <h2>Installment planner</h2>
          <p className="period">Thoughtful plans for the things you choose.</p>
        </div>
        <button
          className="primary"
          onClick={() => open({ kind: "plan", onCreated: showNewPlan })}
        >
          <Plus size={16} /> Add plan
        </button>
      </div>
      <div className="space-installment-banner" data-page-enter="lead">
        <span className="space-tile violet">
          <Timer />
        </span>
        <div>
          <span>Monthly commitment</span>
          <strong>
            {baht2(commitment)} <small>/ month</small>
          </strong>
        </div>
        <span className="space-soft-badge">
          {active.length} active {active.length === 1 ? "plan" : "plans"}
        </span>
        <p>
          Track your progress here.
          <br />
          Record actual payments in Transactions.
        </p>
      </div>
      {plans.length > 0 && (
        <div className="installment-filters">
          <Segmented<PlanFilter>
            label="Installment status filter"
            value={filter}
            onChange={setFilter}
            options={filters}
          />
        </div>
      )}
      {!plans.length ? (
        <section className="card space-empty-state" data-page-enter="item">
          <span className="space-empty-icon">
            <ShoppingBag />
          </span>
          <h3>Your next big thing starts with a plan.</h3>
          <p>
            Add a purchase to calculate its monthly cost and track your
            progress.
          </p>
        </section>
      ) : !visible.length ? (
        <p className="space-empty-note" role="status">
          No{" "}
          {statuses.find(({ value }) => value === filter)?.label.toLowerCase()}{" "}
          installments.
        </p>
      ) : (
        <div className="plan-board">
          {visible.map(({ plan, group, fallback }, index) => {
            const progress = planProgress(plan),
              card = model.activityCards.find((card) => card.id === plan.card),
              color = safeColor(card?.color, fallback),
              next =
                plan.startMonth && progress.remaining
                  ? nextMonth(plan.startMonth, progress.paid)
                  : null;
            return (
              <Fragment key={plan.id}>
                {filter === "all" && visible[index - 1]?.group !== group && (
                  <h3 className="plan-status-heading">
                    {statuses[group]?.label ?? "Other plans"}
                  </h3>
                )}
                <motion.div
                  layout={!calm}
                  transition={{ type: "spring", bounce: 0, duration: 0.35 }}
                >
                  <Card
                    className="plan-card"
                    data-page-enter="item"
                    data-scroll-reveal
                  >
                    <PlanArtwork color={color} plan={plan}>
                      <span className={`pill ${plan.status.toLowerCase()}`}>
                        {statuses[group]?.label ?? plan.status}
                      </span>
                      <Button
                        variant="ghost"
                        className={`space-pin ${pins.has(plan.id) ? "is-pinned" : ""}`}
                        aria-label={`${pins.has(plan.id) ? "Unpin" : "Pin"} ${plan.name}`}
                        aria-pressed={pins.has(plan.id)}
                        onClick={() => {
                          try {
                            store.togglePin(plan.id);
                          } catch (error) {
                            notify((error as Error).message);
                          }
                        }}
                      >
                        <Heart
                          fill={pins.has(plan.id) ? "currentColor" : "none"}
                        />
                      </Button>
                      <div className="space-product-tag">
                        {plan.months} MONTH PLAN
                      </div>
                    </PlanArtwork>
                    <CardContent className="space-product-content">
                      <span className="space-product-category">
                        {card?.name || "Personal installment"}
                      </span>
                      <h3>{plan.name}</h3>
                      <div className="space-product-price">
                        {baht2(plan.monthly)}
                        <span>/ month</span>
                      </div>
                      <p className="space-product-total">
                        {baht2(plan.amount)} purchase · {plan.rate}% monthly
                        interest
                      </p>
                      <div className="budget-track">
                        <motion.i
                          initial={false}
                          animate={{ width: `${progress.percent}%` }}
                          transition={
                            calm
                              ? { duration: 0 }
                              : { type: "spring", bounce: 0, duration: 0.4 }
                          }
                        />
                      </div>
                      <div className="space-plan-progress">
                        <b>
                          {progress.paid} / {plan.months} paid
                        </b>
                        <span>{progress.remaining} to go</span>
                      </div>
                      {next && (
                        <p className="space-plan-next">
                          <Calendar /> Next planned month {next}
                        </p>
                      )}
                      <div className="entry-actions">
                        <Button
                          variant="secondary"
                          onClick={() => open({ kind: "planDetail", plan })}
                        >
                          Details
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => open({ kind: "plan", plan })}
                        >
                          Edit
                        </Button>
                        {plan.status === "Ongoing" && (
                          <Button
                            onClick={() => {
                              try {
                                store.markPlanPaid(plan.id);
                                notify(
                                  "Plan progress updated. Record the actual payment separately in Transactions.",
                                );
                              } catch (error) {
                                notify((error as Error).message);
                              }
                            }}
                          >
                            <Check size={13} /> Mark month paid
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </Fragment>
            );
          })}
        </div>
      )}
    </>
  );
}
