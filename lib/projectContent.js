export function placeholderProject(projectId) {
  const catalog = {
    "site-riverside": {
      name: "Riverside Medical Plaza",
      address: "410 Harbor Ave, Suite 200",
      manager: "Jordan Hale",
      hours: "7:00 AM – 5:00 PM",
      scope: [
        "Replace lobby HVAC filters and belts",
        "Inspect rooftop RTU-3 condensate drain",
        "Document refrigerant pressures",
      ],
      punchList: [
        { id: "p1", text: "Seal gap at mechanical closet door", done: false },
        { id: "p2", text: "Label new shutoff valves", done: true },
        { id: "p3", text: "Submit closeout photos", done: false },
      ],
    },
    "site-oak": {
      name: "Oak Street Offices",
      address: "88 Oak Street",
      manager: "Priya Shah",
      hours: "6:30 AM – 4:00 PM",
      scope: [
        "Install occupancy sensors in restrooms",
        "Re-aim lobby downlights",
        "Test emergency lighting",
      ],
      punchList: [
        { id: "p1", text: "Touch up paint at panel cover", done: false },
        { id: "p2", text: "Update lighting schedule in BMS", done: false },
      ],
    },
  };

  return (
    catalog[projectId] || {
      name: "Assigned job site",
      address: "See facility manager",
      manager: "Facility team",
      hours: "Site hours as posted",
      scope: ["Complete assigned work per contract"],
      punchList: [{ id: "p1", text: "Confirm scope with site contact", done: false }],
    }
  );
}
