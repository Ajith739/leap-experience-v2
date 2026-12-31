/* ==========================================================================
   LEAP Experience V2 — Personal Development Plan (My Plan, 6 Steps)
   Includes working SVG Wheel of Life visualisation, growth areas (<3 rule),
   Heart/Head/Hands placeholders, SMART goals, Mentors, Mentees, PDF print,
   local JSON export, and Email draft notice (prototype export was disabled).
   ========================================================================== */
(function () {
  "use strict";

  var STEPS = [
    { num: 1, title: "Personal Info" },
    { num: 2, title: "Wheel of Life" },
    { num: 3, title: "Select Areas" },
    { num: 4, title: "SMART Goals" },
    { num: 5, title: "My Mentor(s)" },
    { num: 6, title: "My Mentees" }
  ];

  function buildWheelSvg(scores) {
    var cats = window.LEAP_DEMO_SEED.WHEEL_CATEGORIES;
    var n = cats.length;
    var cx = 160, cy = 160, maxR = 110;
    var rings = [1, 2, 3, 4, 5].map(function (lvl) {
      var r = (lvl / 5) * maxR;
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + (lvl === 3 ? "#F44A27" : "#DCDCD6") + '" stroke-dasharray="' + (lvl === 3 ? "4 3" : "") + '" stroke-width="' + (lvl === 3 ? "1.4" : "1") + '"/>';
    }).join("");

    var axes = [];
    var polyPts = [];
    var labels = [];

    cats.forEach(function (c, i) {
      var angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      var x2 = cx + Math.cos(angle) * maxR;
      var y2 = cy + Math.sin(angle) * maxR;
      axes.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#DCDCD6" stroke-width="1"/>');

      var val = Number(scores[c.id] || 3);
      var r = (val / 5) * maxR;
      var px = cx + Math.cos(angle) * r;
      var py = cy + Math.sin(angle) * r;
      polyPts.push(px.toFixed(1) + "," + py.toFixed(1));

      var lx = cx + Math.cos(angle) * (maxR + 26);
      var ly = cy + Math.sin(angle) * (maxR + 22);
      var anchor = Math.cos(angle) > 0.25 ? "start" : (Math.cos(angle) < -0.25 ? "end" : "middle");
      labels.push('<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor + '" font-size="10.5" fill="#0C0C0C" font-weight="600">' + c.label.split(" ")[0] + '</text>');
    });

    return (
      '<svg class="pt-wheel-svg" viewBox="0 0 320 320" role="img" aria-label="Wheel of Life assessment radar chart">' +
        rings +
        axes.join("") +
        '<polygon points="' + polyPts.join(" ") + '" fill="rgba(244,74,39,0.22)" stroke="#0C0C0C" stroke-width="2.5"/>' +
        labels.join("") +
      '</svg>'
    );
  }

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "My Plan (PDP)",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "My Plan" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);

    function ensurePlan() {
      return window.LEAP_STORE.mutate(function (st) {
        if (!st.plan[pId]) {
          var p = st.participants.find(function (x) { return x.id === pId; }) || {};
          st.plan[pId] = {
            currentStep: 1,
            completedSteps: [],
            updatedAt: new Date().toISOString(),
            personalInfo: { fullName: p.name || "", role: "", organisation: "", location: p.location || "", missionStatement: "" },
            wheelOfLife: { spiritual: 3, character: 3, family: 3, health: 3, calling: 3, leadership: 3, stewardship: 3, learning: 3 },
            selectedGrowthAreas: [],
            heartHeadHands: { heartNote: "", headNote: "", handsNote: "" },
            smartGoals: [],
            mentors: [],
            mentees: []
          };
        }
        return st.plan[pId];
      });
    }

    var planData = ensurePlan();
    var activeStep = planData.currentStep || 1;

    function savePlan(fn) {
      window.LEAP_STORE.mutate(function (st) {
        if (!st.plan[pId]) return;
        fn(st.plan[pId]);
        st.plan[pId].updatedAt = new Date().toISOString();
      });
    }

    function markStepDone(stepNum) {
      savePlan(function (pl) {
        pl.completedSteps = pl.completedSteps || [];
        if (pl.completedSteps.indexOf(stepNum) === -1) pl.completedSteps.push(stepNum);
      });
    }

    function render() {
      var s = window.LEAP_STORE.getState();
      var pl = s.plan[pId];
      var done = pl.completedSteps || [];
      var cats = window.LEAP_DEMO_SEED.WHEEL_CATEGORIES;
      var pct = Math.round((done.length / 6) * 100);

      var stepperHtml = STEPS.map(function (st) {
        var cls = "pt-step-btn" + (activeStep === st.num ? " is-active" : (done.indexOf(st.num) !== -1 ? " is-done" : ""));
        return '<button type="button" class="' + cls + '" data-step="' + st.num + '"><span>Step ' + st.num + (done.indexOf(st.num) !== -1 ? " ✓" : "") + '</span><strong>' + esc(st.title) + '</strong></button>';
      }).join("");

      var stepBody = "";
      if (activeStep === 1) {
        var pi = pl.personalInfo || {};
        stepBody =
          '<h2 class="lms-h2">Step 1 — Personal Information</h2>' +
          '<p class="lms-subtle" style="margin:0 0 14px;">Private to you, your facilitators and your mentoring partner when reviewed. Other participants cannot view your plan.</p>' +
          '<div class="lms-grid-2">' +
            '<div class="lms-field"><label class="lms-label" for="pdp-name">Full Name</label><input class="lms-input" id="pdp-name" value="' + esc(pi.fullName) + '"></div>' +
            '<div class="lms-field"><label class="lms-label" for="pdp-role">Role / Title</label><input class="lms-input" id="pdp-role" value="' + esc(pi.role) + '"></div>' +
            '<div class="lms-field"><label class="lms-label" for="pdp-org">Organisation / Church</label><input class="lms-input" id="pdp-org" value="' + esc(pi.organisation) + '"></div>' +
            '<div class="lms-field"><label class="lms-label" for="pdp-loc">Location</label><input class="lms-input" id="pdp-loc" value="' + esc(pi.location) + '"></div>' +
          '</div>' +
          '<div class="lms-field" style="margin-top:12px;"><label class="lms-label" for="pdp-mission">Personal Leadership Mission Statement</label><textarea class="lms-textarea" id="pdp-mission">' + esc(pi.missionStatement) + '</textarea></div>';
      } else if (activeStep === 2) {
        stepBody =
          '<h2 class="lms-h2">Step 2 — My Wheel of Life</h2>' +
          '<p class="lms-subtle" style="margin:0 0 14px;">Rate each area from <strong>1 (Never)</strong> to <strong>5 (Always)</strong>. Areas below 3 (inside the dashed red line) are suggested as growth areas in Step 3. <em>(Sample categories — official LAN categories and Heart/Head/Hands statements pending client confirmation.)</em></p>' +
          '<div class="pt-wheel-layout">' +
            '<div id="wheel-svg-wrap">' + buildWheelSvg(pl.wheelOfLife) + '</div>' +
            '<div>' + cats.map(function (c) {
              var val = pl.wheelOfLife[c.id] || 3;
              return '<div class="pt-slider-row">' +
                '<span style="font-size:13.5px;font-weight:600;">' + esc(c.label) + (val < 3 ? ' <span class="lms-badge lms-badge--orange" style="font-size:10px;">Focus</span>' : "") + '</span>' +
                '<input type="range" min="1" max="5" step="1" value="' + val + '" data-wheel-cat="' + esc(c.id) + '" aria-label="' + esc(c.label) + ' score">' +
                '<strong style="text-align:right;" id="wv-' + esc(c.id) + '">' + val + '/5</strong>' +
              '</div>';
            }).join("") + '</div>' +
          '</div>';
      } else if (activeStep === 3) {
        var suggested = cats.filter(function (c) { return (pl.wheelOfLife[c.id] || 3) < 3; }).map(function (c) { return c.id; });
        stepBody =
          '<h2 class="lms-h2">Step 3 — Select Growth Areas &amp; Heart, Head, Hands</h2>' +
          '<p class="lms-subtle" style="margin:0 0 14px;">Areas rated below 3 on the Wheel of Life are suggested below — nothing changes until you confirm your selection.</p>' +
          '<div class="lms-grid-2" style="margin-bottom:18px;">' + cats.map(function (c) {
            var checked = (pl.selectedGrowthAreas || []).indexOf(c.id) !== -1;
            var isSug = suggested.indexOf(c.id) !== -1;
            return '<label class="lms-card lms-card--tight lms-check-row" style="border-color:' + (checked ? "#F44A27" : "#E1E1DD") + ';">' +
              '<input type="checkbox" data-area-cb="' + esc(c.id) + '"' + (checked ? " checked" : "") + '>' +
              '<div><strong>' + esc(c.label) + '</strong> ' + (isSug ? '<span class="lms-badge lms-badge--orange">Suggested (&lt;3)</span>' : "") +
                '<div class="lms-subtle">Current rating: ' + (pl.wheelOfLife[c.id] || 3) + ' of 5</div></div>' +
            '</label>';
          }).join("") + '</div>' +
          '<div class="lms-alert lms-alert--warn">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Heart, Head &amp; Hands Assessment:</strong> Official assessment statements and scoring rules await supply from Lead Africa Network. No unverified statements are invented here.</div></div>';
      } else if (activeStep === 4) {
        var goalsHtml = (pl.smartGoals || []).map(function (g) {
          return '<div class="lms-card lms-card--warm lms-card--tight">' +
            '<div class="lms-row lms-row--between" style="margin-bottom:6px;">' +
              '<span class="lms-badge lms-badge--orange">' + esc(g.area) + '</span>' +
              '<button type="button" class="lms-btn lms-btn--ghost lms-btn--sm" data-del-goal="' + esc(g.id) + '">Remove</button>' +
            '</div>' +
            '<strong style="font-size:14.5px;display:block;margin-bottom:4px;">' + esc(g.statement) + '</strong>' +
            '<div class="lms-subtle">Activity: ' + esc(g.activity) + ' · ' + esc(g.startDate) + ' → ' + esc(g.targetDate) + ' · Partner: ' + esc(g.accountabilityPartner) + '</div>' +
          '</div>';
        }).join("");

        stepBody =
          '<h2 class="lms-h2">Step 4 — My SMART Goals &amp; Action Plan</h2>' +
          '<p class="lms-subtle" style="margin:0 0 14px;">Goals are for personal development and monthly review — they are <strong>not</strong> part of the certificate calculation.</p>' +
          '<div class="lms-stack-sm" style="margin-bottom:16px;">' + (goalsHtml || '<p class="lms-subtle">No goals added yet.</p>') + '</div>' +
          '<form id="pdp-add-goal" class="lms-card lms-card--tight lms-stack-sm">' +
            '<h3 class="lms-h3">Add a SMART Goal</h3>' +
            '<div class="lms-grid-2">' +
              '<div class="lms-field"><label class="lms-label" for="g-area">Growth Area</label><input class="lms-input" id="g-area" placeholder="e.g. Team Leadership" required></div>' +
              '<div class="lms-field"><label class="lms-label" for="g-partner">Accountability Partner</label><input class="lms-input" id="g-partner" placeholder="Name & role" required></div>' +
            '</div>' +
            '<div class="lms-field"><label class="lms-label" for="g-stmt">SMART Goal Statement</label><textarea class="lms-textarea" id="g-stmt" style="min-height:70px;" required placeholder="Specific, measurable goal…"></textarea></div>' +
            '<div class="lms-grid-3">' +
              '<div class="lms-field"><label class="lms-label" for="g-act">Recurring Activity</label><input class="lms-input" id="g-act" required placeholder="e.g. Weekly check-in"></div>' +
              '<div class="lms-field"><label class="lms-label" for="g-start">Start Date</label><input class="lms-input" id="g-start" type="date" value="2026-09-16" required></div>' +
              '<div class="lms-field"><label class="lms-label" for="g-end">Target Date</label><input class="lms-input" id="g-end" type="date" value="2026-11-30" required></div>' +
            '</div>' +
            '<div><button type="submit" class="lms-btn lms-btn--dark lms-btn--sm">Add Goal</button></div>' +
          '</form>';
      } else if (activeStep === 5 || activeStep === 6) {
        var isMentor = activeStep === 5;
        var list = isMentor ? (pl.mentors || []) : (pl.mentees || []);
        var noun = isMentor ? "Mentor" : "Mentee";
        stepBody =
          '<h2 class="lms-h2">Step ' + activeStep + ' — My ' + noun + '(s)</h2>' +
          '<p class="lms-subtle" style="margin:0 0 14px;">Record your ' + noun.toLowerCase() + ' relationships, meeting frequency and focus areas.</p>' +
          '<div class="lms-stack-sm" style="margin-bottom:16px;">' +
            (list.length ? list.map(function (m) {
              return '<div class="lms-card lms-card--warm lms-card--tight lms-row lms-row--between">' +
                '<div><strong>' + esc(m.name) + '</strong> <span class="lms-badge lms-badge--neutral">' + esc(m.frequency) + '</span>' +
                '<div class="lms-subtle">' + esc(m.role) + ' · Focus: ' + esc(m.focus) + '</div></div>' +
                '<button type="button" class="lms-btn lms-btn--ghost lms-btn--sm" data-del-rel="' + esc(m.id) + '">Remove</button>' +
              '</div>';
            }).join("") : '<p class="lms-subtle">No ' + noun.toLowerCase() + 's added yet.</p>') +
          '</div>' +
          '<form id="pdp-add-rel" class="lms-card lms-card--tight lms-stack-sm">' +
            '<h3 class="lms-h3">Add a ' + noun + '</h3>' +
            '<div class="lms-grid-2">' +
              '<div class="lms-field"><label class="lms-label" for="r-name">Full Name</label><input class="lms-input" id="r-name" required></div>' +
              '<div class="lms-field"><label class="lms-label" for="r-role">Primary Role</label><input class="lms-input" id="r-role" required></div>' +
              '<div class="lms-field"><label class="lms-label" for="r-freq">Meeting Frequency</label><select class="lms-select" id="r-freq"><option>Weekly</option><option>Fortnightly</option><option selected>Monthly</option><option>Quarterly</option><option>As needed</option></select></div>' +
              '<div class="lms-field"><label class="lms-label" for="r-focus">Areas of Focus</label><input class="lms-input" id="r-focus" required></div>' +
            '</div>' +
            '<div><button type="submit" class="lms-btn lms-btn--dark lms-btn--sm">Add ' + noun + '</button></div>' +
          '</form>';
      }

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-card lms-card--tight">' +
            '<div class="lms-row lms-row--between" style="margin-bottom:10px;">' +
              '<div><strong>Personal Development Plan</strong> <span class="lms-subtle">· ' + done.length + ' of 6 steps saved (' + pct + '%)</span></div>' +
              '<div class="lms-row lms-no-print" style="gap:6px;">' +
                '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" id="pdp-export-json">Export JSON</button>' +
                '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" id="pdp-email-btn">Email my plan</button>' +
                '<button type="button" class="lms-btn lms-btn--dark lms-btn--sm" id="pdp-pdf-btn">Download PDF</button>' +
              '</div>' +
            '</div>' +
            '<div class="lms-progress-track"><div class="lms-progress-fill' + (pct === 100 ? " lms-progress-fill--ok" : "") + '" style="width:' + pct + '%;"></div></div>' +
            '<p class="lms-subtle" style="margin:8px 0 0;">Note: Export buttons were disabled in the original prototype; enabled here for fictional demo review (PDF uses browser Print-to-PDF, Email opens a local draft).</p>' +
          '</div>' +
          '<div class="pt-stepper lms-no-print">' + stepperHtml + '</div>' +
          '<div class="lms-card">' +
            stepBody +
            '<div class="lms-row lms-row--between lms-no-print" style="margin-top:20px;padding-top:16px;border-top:1px solid #E1E1DD;">' +
              '<button type="button" class="lms-btn lms-btn--outline" id="pdp-prev"' + (activeStep === 1 ? " disabled" : "") + '>← Previous Step</button>' +
              '<div class="lms-row" style="gap:8px;">' +
                '<button type="button" class="lms-btn lms-btn--outline" id="pdp-save-btn">Save draft</button>' +
                '<button type="button" class="lms-btn lms-btn--primary" id="pdp-next">' + (activeStep < 6 ? "Save & Next Step →" : "Complete Step 6 ✓") + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-step]").forEach(function (b) {
        b.addEventListener("click", function () { activeStep = Number(b.getAttribute("data-step")); render(); });
      });

      document.getElementById("pdp-prev").addEventListener("click", function () {
        if (activeStep > 1) { activeStep--; render(); }
      });

      function captureStepFields() {
        if (activeStep === 1) {
          savePlan(function (x) {
            x.personalInfo = {
              fullName: document.getElementById("pdp-name").value.trim(),
              role: document.getElementById("pdp-role").value.trim(),
              organisation: document.getElementById("pdp-org").value.trim(),
              location: document.getElementById("pdp-loc").value.trim(),
              missionStatement: document.getElementById("pdp-mission").value.trim()
            };
          });
        }
      }

      document.getElementById("pdp-save-btn").addEventListener("click", function () {
        captureStepFields();
        markStepDone(activeStep);
        window.LEAP_SHELL.toast("Step " + activeStep + " saved to My Plan.", "ok");
        render();
      });

      document.getElementById("pdp-next").addEventListener("click", function () {
        captureStepFields();
        markStepDone(activeStep);
        if (activeStep < 6) {
          activeStep++;
          window.LEAP_SHELL.toast("Step saved. Moving to Step " + activeStep + ".", "ok");
        } else {
          window.LEAP_SHELL.toast("All 6 steps of your Personal Development Plan updated!", "ok");
        }
        render();
      });

      shell.bodyEl.querySelectorAll("[data-wheel-cat]").forEach(function (inp) {
        inp.addEventListener("input", function () {
          var cid = inp.getAttribute("data-wheel-cat");
          var val = Number(inp.value);
          savePlan(function (x) { x.wheelOfLife[cid] = val; });
          document.getElementById("wv-" + cid).textContent = val + "/5";
          document.getElementById("wheel-svg-wrap").innerHTML = buildWheelSvg(window.LEAP_STORE.getState().plan[pId].wheelOfLife);
        });
      });

      shell.bodyEl.querySelectorAll("[data-area-cb]").forEach(function (cb) {
        cb.addEventListener("change", function () {
          var cid = cb.getAttribute("data-area-cb");
          savePlan(function (x) {
            x.selectedGrowthAreas = x.selectedGrowthAreas || [];
            var i = x.selectedGrowthAreas.indexOf(cid);
            if (cb.checked && i === -1) x.selectedGrowthAreas.push(cid);
            if (!cb.checked && i !== -1) x.selectedGrowthAreas.splice(i, 1);
          });
        });
      });

      var goalForm = document.getElementById("pdp-add-goal");
      if (goalForm) goalForm.addEventListener("submit", function (e) {
        e.preventDefault();
        savePlan(function (x) {
          x.smartGoals = x.smartGoals || [];
          x.smartGoals.push({
            id: "goal-" + Date.now(),
            area: document.getElementById("g-area").value.trim(),
            statement: document.getElementById("g-stmt").value.trim(),
            activity: document.getElementById("g-act").value.trim(),
            startDate: document.getElementById("g-start").value,
            targetDate: document.getElementById("g-end").value,
            accountabilityPartner: document.getElementById("g-partner").value.trim(),
            status: "in_progress"
          });
        });
        markStepDone(4);
        window.LEAP_SHELL.toast("SMART goal added.", "ok");
        render();
      });

      shell.bodyEl.querySelectorAll("[data-del-goal]").forEach(function (b) {
        b.addEventListener("click", function () {
          var gid = b.getAttribute("data-del-goal");
          savePlan(function (x) { x.smartGoals = x.smartGoals.filter(function (g) { return g.id !== gid; }); });
          render();
        });
      });

      var relForm = document.getElementById("pdp-add-rel");
      if (relForm) relForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var item = {
          id: "rel-" + Date.now(),
          name: document.getElementById("r-name").value.trim(),
          role: document.getElementById("r-role").value.trim(),
          frequency: document.getElementById("r-freq").value,
          focus: document.getElementById("r-focus").value.trim()
        };
        savePlan(function (x) {
          if (activeStep === 5) { x.mentors = x.mentors || []; x.mentors.push(item); }
          else { x.mentees = x.mentees || []; x.mentees.push(item); }
        });
        markStepDone(activeStep);
        window.LEAP_SHELL.toast("Saved.", "ok");
        render();
      });

      shell.bodyEl.querySelectorAll("[data-del-rel]").forEach(function (b) {
        b.addEventListener("click", function () {
          var rid = b.getAttribute("data-del-rel");
          savePlan(function (x) {
            if (activeStep === 5) x.mentors = x.mentors.filter(function (m) { return m.id !== rid; });
            else x.mentees = x.mentees.filter(function (m) { return m.id !== rid; });
          });
          render();
        });
      });

      document.getElementById("pdp-export-json").addEventListener("click", function () {
        var data = window.LEAP_STORE.getState().plan[pId];
        window.LEAP_SHELL.downloadBlob("leap-my-plan-demo.json", JSON.stringify(data, null, 2), "application/json");
        window.LEAP_SHELL.toast("Exported fictional My Plan JSON.", "ok");
      });

      document.getElementById("pdp-pdf-btn").addEventListener("click", function () {
        window.LEAP_SHELL.toast("Opening print dialog — choose 'Save as PDF' to export.", "ok");
        setTimeout(function () { window.print(); }, 200);
      });

      document.getElementById("pdp-email-btn").addEventListener("click", function () {
        window.LEAP_SHELL.openModal({
          title: "Email My Plan (Demo Action)",
          bodyHtml:
            '<p style="margin:0 0 12px;font-size:14px;line-height:1.5;">No email server is active in this frontend demonstration. You can open a pre-filled local email draft below or export your plan as JSON/PDF.</p>' +
            '<a class="lms-btn lms-btn--primary lms-btn--sm" href="mailto:?subject=My%20LEAP%20Personal%20Development%20Plan%20(Demo)&body=Attached%20from%20my%20LEAP%20Experience%20demonstration%20export.">Open Email Draft</a>'
        });
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
