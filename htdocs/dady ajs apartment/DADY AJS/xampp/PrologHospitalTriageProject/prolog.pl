/*========================================
  HOSPITAL TRIAGE AGENT
  Demonstrating four AI agent types
========================================*/


/*========================================
  1. SIMPLE REFLEX AGENT
  Uses only IF-THEN rules (no memory)
========================================*/

triage_simple(symptom(chest_pain), priority(high)).
triage_simple(symptom(severe_bleeding), priority(high)).
triage_simple(symptom(high_fever), priority(medium)).
triage_simple(symptom(headache), priority(low)).
triage_simple(symptom(cold), priority(low)).

check_simple(Symptom) :-
    triage_simple(symptom(Symptom), priority(Level)),
    write('Priority Level: '), write(Level), nl.



/*========================================
  2. MODEL-BASED REFLEX AGENT
  Uses internal state (memory)
========================================*/

:- dynamic patient_state/2.

update_patient(Name, Symptom) :-
    assertz(patient_state(Name, Symptom)).

triage_model(Name) :-
    patient_state(Name, chest_pain),
    write(Name), write(' requires IMMEDIATE treatment'), nl.

triage_model(Name) :-
    patient_state(Name, high_fever),
    write(Name), write(' should wait for doctor'), nl.

triage_model(Name) :-
    patient_state(Name, headache),
    write(Name), write(' can wait longer'), nl.



/*========================================
  3. GOAL-BASED AGENT
  Goal: treat critical patients first
========================================*/

goal(treat_critical_patient).

critical(chest_pain).
critical(severe_bleeding).

treat_patient(Symptom) :-
    critical(Symptom),
    goal(treat_critical_patient),
    write('Action: Send patient to Emergency Room'), nl.

treat_patient(Symptom) :-
    \+ critical(Symptom),
    write('Action: Send patient to General Ward'), nl.



/*========================================
  4. UTILITY-BASED AGENT
  Chooses best action based on utility score
========================================*/

utility(chest_pain, 100).
utility(severe_bleeding, 95).
utility(high_fever, 60).
utility(headache, 30).
utility(cold, 10).

best_action(Symptom) :-
    utility(Symptom, Score),
    Score >= 90,
    write('Highest priority treatment'), nl.

best_action(Symptom) :-
    utility(Symptom, Score),
    Score >= 50,
    Score < 90,
    write('Moderate priority treatment'), nl.

best_action(Symptom) :-
    utility(Symptom, Score),
    Score < 50,
    write('Low priority treatment'), nl.