import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/user.models.js";
import Event from "../models/event.models.js";
import Registration from "../models/registration.models.js";
import Feedback from "../models/feedback.models.js";
import Media from "../models/media.model.js";
import Attendance from "../models/attendance.models.js";
import Certificate from "../models/certificate.models.js";

dotenv.config();

// Helper function to create users
async function ensureUser({
  username,
  email,
  role,
  fullName,
  department,
  enrollmentNo,
  mobile,
}) {
  let user = await User.findOne({ email });
  if (!user) {
    const password = "password123";
    user = await User.create({
      username,
      email,
      password,
      role,
      fullName,
      mobile: mobile || "9999999999",
      department: department || "Computer Science",
      enrollmentNo: enrollmentNo || `ENR-${role.toUpperCase()}-${Date.now()}`,
      emailVerified: role === "admin" ? true : false, // Admin users are verified by default
    });
  } else {
    // Update existing admin users to be verified
    if (role === "admin" && !user.emailVerified) {
      user.emailVerified = true;
      user.emailVerificationToken = null;
      user.emailVerificationExpires = null;
      await user.save();
    }
  }
  return user;
}

// Helper function to create events
async function ensureEvent(eventData) {
  let event = await Event.findOne({ title: eventData.title });
  if (!event) {
    event = await Event.create(eventData);
  }
  return event;
}

// Helper function to create registrations
async function ensureRegistration(
  eventId,
  participantId,
  status = "approved"
) {
  let registration = await Registration.findOne({
    event: eventId,
    participant: participantId,
  });
  if (!registration) {
    registration = await Registration.create({
      event: eventId,
      participant: participantId,
      status,
    });
  }
  return registration;
}

// Helper function to create feedback
async function ensureFeedback(
  eventId,
  participantId,
  rating,
  comments,
  componentRatings
) {
  let feedback = await Feedback.findOne({
    event: eventId,
    participant: participantId,
  });
  if (!feedback) {
    feedback = await Feedback.create({
      event: eventId,
      participant: participantId,
      rating,
      comments,
      componentRatings,
    });
  }
  return feedback;
}

// Helper function to create media
async function ensureMedia(eventId, uploadedById, fileType, fileUrl, caption) {
  let media = await Media.findOne({ event: eventId, fileUrl });
  if (!media) {
    media = await Media.create({
      event: eventId,
      uploadedBy: uploadedById,
      fileType,
      fileUrl,
      caption,
    });
  }
  return media;
}

// Helper function to create attendance
async function ensureAttendance(eventId, participantId, attended = true) {
  let attendance = await Attendance.findOne({
    event: eventId,
    participant: participantId,
  });
  if (!attendance) {
    attendance = await Attendance.create({
      event: eventId,
      participant: participantId,
      attended,
    });
  }
  return attendance;
}

// Helper function to create certificates
async function ensureCertificate(
  eventId,
  participantId,
  certificateUrl,
  feePaid = false
) {
  let certificate = await Certificate.findOne({
    event: eventId,
    participant: participantId,
  });
  if (!certificate) {
    certificate = await Certificate.create({
      event: eventId,
      participant: participantId,
      certificateUrl,
      feePaid,
    });
  }
  return certificate;
}

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

async function run() {
  const uri = 'mongodb+srv://mjservices410:minhajdb@fullstack.2lmlegp.mongodb.net/'
;
  console.log(uri)
  if (!uri) throw new Error("MONGODB_URI missing");
  await connectDB(uri);
  console.log("Connected to DB");

  // Clear existing data (optional - comment out if you want to keep existing data)
  console.log("Clearing existing data...");
  await User.deleteMany({});
  await Event.deleteMany({});
  await Registration.deleteMany({});
  await Feedback.deleteMany({});
  await Media.deleteMany({});
  await Attendance.deleteMany({});
  await Certificate.deleteMany({});

  // Create Admin Users
  console.log("Creating admin users...");
  const admin1 = await ensureUser({
    username: "admin.director",
    email: "mjservices410@gmail.com",
    role: "admin",
    fullName: "Dr. Rajesh Kumar",
    department: "Administration",
    enrollmentNo: "ADMIN-DIR-001",
    mobile: "9876543210",
  });

  const admin2 = await ensureUser({
    username: "admin.coordinator",
    email: "ayancoder8@gmail.com",
    role: "admin",
    fullName: "Prof. Anita Sharma",
    department: "Student Affairs",
    enrollmentNo: "ADMIN-COORD-002",
    mobile: "9876543211",
  });

  // Create Organizer Users
  console.log("Creating organizer users...");
  const organizers = [];
  const organizerData = [
    {
      username: "dr.sarah.johnson",
      email: "organizer1@eventsphere.com",
      fullName: "Dr. Sarah Johnson",
      department: "Computer Science & Engineering",
      enrollmentNo: "FAC-CSE-001",
    },
    {
      username: "prof.michael.chen",
      email: "organizer2@eventsphere.com",
      fullName: "Prof. Michael Chen",
      department: "Electronics & Communication",
      enrollmentNo: "FAC-ECE-002",
    },
    {
      username: "ms.priya.sharma",
      email: "organizer3@eventsphere.com",
      fullName: "Ms. Priya Sharma",
      department: "Cultural Affairs",
      enrollmentNo: "STAFF-CUL-003",
    },
    {
      username: "mr.david.wilson",
      email: "organizer4@eventsphere.com",
      fullName: "Mr. David Wilson",
      department: "Physical Education & Sports",
      enrollmentNo: "STAFF-SPT-004",
    },
  ];

  for (const orgData of organizerData) {
    const organizer = await ensureUser({ ...orgData, role: "organizer" });
    organizers.push(organizer);
  }

  // Create Participant Users
  console.log("Creating participant users...");
  const participants = [];
  const participantData = [
    {
      username: "alex.thompson",
      email: "student1@eventsphere.com",
      fullName: "Alex Thompson",
      department: "Computer Science & Engineering",
      enrollmentNo: "21CSE001",
    },
    {
      username: "emma.davis",
      email: "student2@eventsphere.com",
      fullName: "Emma Davis",
      department: "Electronics & Communication",
      enrollmentNo: "21ECE002",
    },
    {
      username: "james.wilson",
      email: "student3@eventsphere.com",
      fullName: "James Wilson",
      department: "Mechanical Engineering",
      enrollmentNo: "21ME003",
    },
    {
      username: "sophia.brown",
      email: "student4@eventsphere.com",
      fullName: "Sophia Brown",
      department: "Computer Science & Engineering",
      enrollmentNo: "21CSE004",
    },
    {
      username: "oliver.garcia",
      email: "student5@eventsphere.com",
      fullName: "Oliver Garcia",
      department: "Civil Engineering",
      enrollmentNo: "21CE005",
    },
    {
      username: "isabella.martinez",
      email: "student6@eventsphere.com",
      fullName: "Isabella Martinez",
      department: "Electronics & Communication",
      enrollmentNo: "21ECE006",
    },
    {
      username: "lucas.anderson",
      email: "student7@eventsphere.com",
      fullName: "Lucas Anderson",
      department: "Computer Science & Engineering",
      enrollmentNo: "21CSE007",
    },
    {
      username: "ava.taylor",
      email: "student8@eventsphere.com",
      fullName: "Ava Taylor",
      department: "Mechanical Engineering",
      enrollmentNo: "21ME008",
    },
  ];

  for (const partData of participantData) {
    const participant = await ensureUser({ ...partData, role: "participant" });
    participants.push(participant);
  }

  // Create Events
  console.log("Creating events...");
  const events = [];
  const eventData = [
    // Technical Events
    {
      title: "TechFest 2024 - Innovation Summit",
      description:
        "Annual technical festival featuring coding competitions, robotics exhibitions, AI workshops, and tech talks by industry leaders. Experience cutting-edge technology and innovation.",
      category: "technical",
      date: daysFromNow(5),
      time: "09:00 AM",
      endTime: "06:00 PM",
      venue: "Dr. A.P.J. Abdul Kalam Auditorium",
      organizer: organizers[0]._id,
      maxSeats: 300,
      bannerImage:
        "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&h=600&fit=crop",
      waitlistEnabled: true,
      status: "approved",
    },
    {
      title: "AI & Machine Learning Workshop",
      description:
        "Comprehensive hands-on workshop covering Deep Learning, Neural Networks, and practical AI implementation. Industry experts will guide you through real-world projects.",
      category: "workshop",
      date: daysFromNow(10),
      time: "10:00 AM",
      endTime: "05:00 PM",
      venue: "Advanced Computing Laboratory",
      organizer: organizers[0]._id,
      maxSeats: 60,
      bannerImage:
        "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=600&fit=crop",
      waitlistEnabled: true,
      status: "approved",
    },
    {
      title: "CodeStorm Hackathon 2024",
      description:
        "48-hour intensive coding marathon where teams develop innovative solutions to real-world challenges. Win exciting prizes worth ₹1,00,000 and internship opportunities!",
      category: "competition",
      date: daysFromNow(15),
      time: "06:00 PM",
      endTime: "06:00 PM",
      venue: "Innovation & Incubation Center",
      organizer: organizers[1]._id,
      maxSeats: 120,
      bannerImage:
        "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&h=600&fit=crop",
      waitlistEnabled: true,
      status: "approved",
    },
    {
      title: "Cybersecurity & Ethical Hacking Seminar",
      description:
        "Explore the latest cybersecurity threats, defense mechanisms, and ethical hacking techniques. Learn from certified security professionals and get hands-on experience.",
      category: "seminar",
      date: daysFromNow(20),
      time: "02:00 PM",
      endTime: "05:00 PM",
      venue: "Cyber Security Lab",
      organizer: organizers[1]._id,
      maxSeats: 80,
      bannerImage:
        "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&h=600&fit=crop",
      waitlistEnabled: false,
      status: "approved",
    },
    // Cultural Events
    {
      title: "Sanskriti 2024 - Cultural Extravaganza",
      description:
        "Grand cultural festival celebrating diversity through music, dance, drama, and art. Witness spectacular performances by talented students from various cultural backgrounds.",
      category: "cultural",
      date: daysFromNow(8),
      time: "06:00 PM",
      endTime: "10:00 PM",
      venue: "Rabindranath Tagore Open Air Theatre",
      organizer: organizers[2]._id,
      maxSeats: 800,
      bannerImage:
        "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&h=600&fit=crop",
      waitlistEnabled: false,
      status: "approved",
    },
    {
      title: "Nritya Sangam - Inter-College Dance Championship",
      description:
        "Premier dance competition featuring classical, contemporary, folk, and fusion dance forms. Compete with the best dancers from across colleges and win prestigious awards.",
      category: "competition",
      date: daysFromNow(12),
      time: "04:00 PM",
      endTime: "08:00 PM",
      venue: "Kalakshetra Cultural Complex",
      organizer: organizers[2]._id,
      maxSeats: 200,
      bannerImage:
        "https://images.unsplash.com/photo-1508700929628-666bc8bd84ea?w=800&h=600&fit=crop",
      waitlistEnabled: true,
      status: "approved",
    },
    // Sports Events
    {
      title: "Khel Mahotsav 2024 - Annual Sports Festival",
      description:
        "Grand annual sports festival featuring athletics, team sports, and individual competitions. Showcase your sporting talent and compete for the championship across multiple categories.",
      category: "sports",
      date: daysFromNow(7),
      time: "08:00 AM",
      endTime: "06:00 PM",
      venue: "Dhyan Chand Sports Complex",
      organizer: organizers[3]._id,
      maxSeats: 500,
      bannerImage:
        "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop",
      waitlistEnabled: false,
      status: "approved",
    },
    {
      title: "Inter-College Cricket Championship",
      description:
        "Premier cricket tournament featuring teams from leading engineering colleges. Battle for the coveted championship trophy and represent your institution with pride.",
      category: "competition",
      date: daysFromNow(25),
      time: "09:00 AM",
      endTime: "05:00 PM",
      venue: "Kapil Dev Cricket Stadium",
      organizer: organizers[3]._id,
      maxSeats: 300,
      bannerImage:
        "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&h=600&fit=crop",
      waitlistEnabled: true,
      status: "approved",
    },
    // Annual Day Function
    {
      title: "Convocation Ceremony 2024",
      description:
        "Grand annual convocation ceremony celebrating academic achievements. Distinguished guests, award presentations, and cultural performances mark this prestigious event.",
      category: "other",
      date: daysFromNow(30),
      time: "10:00 AM",
      endTime: "02:00 PM",
      venue: "Swami Vivekananda Convention Center",
      organizer: organizers[0]._id,
      maxSeats: 1000,
      bannerImage:
        "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&h=600&fit=crop",
      waitlistEnabled: false,
      status: "approved",
    },
    // Past Events
    {
      title: "Full-Stack Web Development Bootcamp",
      description:
        "Intensive 5-day bootcamp covering modern web technologies: React.js, Node.js, Express, MongoDB, and deployment strategies. Build real-world projects with industry mentors.",
      category: "workshop",
      date: daysFromNow(-5),
      time: "10:00 AM",
      endTime: "05:00 PM",
      venue: "Software Development Lab",
      organizer: organizers[0]._id,
      maxSeats: 50,
      bannerImage:
        "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800&h=600&fit=crop",
      waitlistEnabled: false,
      status: "completed",
    },
    {
      title: "Swar Sangam - Music Festival",
      description:
        "Melodious evening featuring classical, contemporary, and fusion music performances by talented student artists and guest musicians.",
      category: "cultural",
      date: daysFromNow(-10),
      time: "07:00 PM",
      endTime: "10:00 PM",
      venue: "Pandit Jasraj Music Amphitheater",
      organizer: organizers[2]._id,
      maxSeats: 400,
      bannerImage:
        "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&h=600&fit=crop",
      waitlistEnabled: false,
      status: "completed",
    },
    {
      title: "StartUp Pitch Competition 2024",
      description:
        "Entrepreneurship competition where innovative business ideas meet venture capitalists. Present your startup concepts and win funding opportunities up to ₹5 lakhs.",
      category: "competition",
      date: daysFromNow(18),
      time: "02:00 PM",
      endTime: "06:00 PM",
      venue: "Entrepreneurship Development Center",
      organizer: organizers[1]._id,
      maxSeats: 150,
      bannerImage:
        "https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&h=600&fit=crop",
      waitlistEnabled: true,
      status: "approved",
    },
    {
      title: "Green Earth Summit - Environmental Awareness",
      description:
        "Comprehensive seminar on climate change, renewable energy, and sustainable development. Expert speakers from environmental organizations and government agencies.",
      category: "seminar",
      date: daysFromNow(-15),
      time: "11:00 AM",
      endTime: "04:00 PM",
      venue: "Environmental Sciences Auditorium",
      organizer: organizers[1]._id,
      maxSeats: 200,
      bannerImage:
        "https://images.unsplash.com/photo-1569163139394-de4466c4b2a0?w=800&h=600&fit=crop",
      waitlistEnabled: false,
      status: "completed",
    },
  ];

  for (const data of eventData) {
    const event = await ensureEvent(data);
    events.push(event);
  }

  // Create Registrations
  console.log("Creating registrations...");
  const registrations = [];

  // Register participants for various events
  const registrationData = [
    // TechFest registrations
    { eventIndex: 0, participantIndices: [0, 1, 2, 3, 4] },
    // AI Workshop registrations
    { eventIndex: 1, participantIndices: [0, 1, 5, 6] },
    // Hackathon registrations
    { eventIndex: 2, participantIndices: [0, 2, 3, 6, 7] },
    // Cultural Night registrations
    { eventIndex: 4, participantIndices: [1, 3, 4, 5, 6, 7] },
    // Dance Competition registrations
    { eventIndex: 5, participantIndices: [1, 3, 5] },
    // Sports Day registrations
    { eventIndex: 6, participantIndices: [2, 4, 6, 7] },
    // Cricket Tournament registrations
    { eventIndex: 7, participantIndices: [0, 2, 4, 6] },
    // Business Plan Competition registrations
    { eventIndex: 11, participantIndices: [0, 1, 3, 5, 6] },
  ];

  for (const regData of registrationData) {
    const event = events[regData.eventIndex];
    if (event) {
      for (const participantIndex of regData.participantIndices) {
        const participant = participants[participantIndex];
        if (participant) {
          const registration = await ensureRegistration(event._id, participant._id);
          registrations.push(registration);
        } else {
          console.warn(`Participant at index ${participantIndex} not found, skipping registration`);
        }
      }
    } else {
      console.warn(`Event at index ${regData.eventIndex} not found, skipping registrations`);
    }
  }

  // Create Feedback for completed events
  console.log("Creating feedback...");
  const completedEvents = events.filter((e) => e.status === "completed");
  const feedbackData = [
    {
      rating: 5,
      comments:
        "Excellent workshop! Learned a lot about modern web development.",
      componentRatings: {
        venue: 5,
        coordination: 5,
        technical: 5,
        hospitality: 4,
      },
    },
    {
      rating: 4,
      comments: "Great music and performances. Well organized event.",
      componentRatings: {
        venue: 4,
        coordination: 5,
        technical: 4,
        hospitality: 5,
      },
    },
    {
      rating: 5,
      comments:
        "Very informative seminar about environmental issues. Highly recommended!",
      componentRatings: {
        venue: 5,
        coordination: 4,
        technical: 5,
        hospitality: 4,
      },
    },
  ];

  for (let i = 0; i < completedEvents.length; i++) {
    const event = completedEvents[i];
    const feedback = feedbackData[i] || feedbackData[0];

    // Create feedback from multiple participants
    for (let j = 0; j < Math.min(3, participants.length); j++) {
      const participant = participants[j];
      await ensureFeedback(
        event._id,
        participant._id,
        feedback.rating,
        feedback.comments,
        feedback.componentRatings
      );
    }
  }

  // Create Media for events
  console.log("Creating media...");
  const mediaData = [
    {
      eventIndex: 9,
      fileType: "image",
      fileUrl:
        "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800&h=600&fit=crop",
      caption: "Full-Stack Bootcamp - Hands-on Coding Session",
    },
    {
      eventIndex: 9,
      fileType: "image",
      fileUrl:
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&h=600&fit=crop",
      caption: "Students collaborating on React projects",
    },
    {
      eventIndex: 9,
      fileType: "image",
      fileUrl:
        "https://images.unsplash.com/photo-1517180102446-f3ece451e9d8?w=800&h=600&fit=crop",
      caption: "Industry mentor guiding students",
    },
    {
      eventIndex: 10,
      fileType: "image",
      fileUrl:
        "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&h=600&fit=crop",
      caption: "Swar Sangam - Classical music performance",
    },
    {
      eventIndex: 10,
      fileType: "image",
      fileUrl:
        "https://images.unsplash.com/photo-1508700929628-666bc8bd84ea?w=800&h=600&fit=crop",
      caption: "Student fusion band captivating the audience",
    },
    {
      eventIndex: 10,
      fileType: "image",
      fileUrl:
        "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&h=600&fit=crop",
      caption: "Audience enjoying the musical evening",
    },
    {
      eventIndex: 12,
      fileType: "image",
      fileUrl:
        "https://images.unsplash.com/photo-1569163139394-de4466c4b2a0?w=800&h=600&fit=crop",
      caption: "Green Earth Summit - Expert panel discussion",
    },
    {
      eventIndex: 12,
      fileType: "image",
      fileUrl:
        "https://images.unsplash.com/photo-1540574163026-643ea20ade25?w=800&h=600&fit=crop",
      caption: "Interactive sustainability workshop",
    },
    {
      eventIndex: 12,
      fileType: "image",
      fileUrl:
        "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&h=600&fit=crop",
      caption: "Students participating in environmental pledge",
    },
  ];

  for (const media of mediaData) {
    const event = events[media.eventIndex];
    if (event) {
      await ensureMedia(
        event._id,
        organizers[0]._id,
        media.fileType,
        media.fileUrl,
        media.caption
      );
    } else {
      console.warn(`Event at index ${media.eventIndex} not found, skipping media creation`);
    }
  }

  // Create Attendance for completed events
  console.log("Creating attendance records...");
  for (const event of completedEvents) {
    // Mark attendance for some participants
    for (let i = 0; i < Math.min(5, participants.length); i++) {
      const participant = participants[i];
      await ensureAttendance(event._id, participant._id, true);
    }
  }

  // Create Certificates for attended events
  console.log("Creating certificates...");
  for (const event of completedEvents) {
    // Create certificates for participants who attended
    for (let i = 0; i < Math.min(3, participants.length); i++) {
      const participant = participants[i];
      const certificateUrl = `https://certificates.eventsphere.com/${event._id}/${participant._id}.pdf`;
      await ensureCertificate(
        event._id,
        participant._id,
        certificateUrl,
        Math.random() > 0.5
      ); // Random fee payment status
    }
  }

  // Update event currentBooked counts
  console.log("Updating event registration counts...");
  for (const event of events) {
    const registrationCount = await Registration.countDocuments({
      event: event._id,
      status: { $in: ["confirmed", "waitlist"] },
    });
    await Event.findByIdAndUpdate(event._id, {
      currentBooked: registrationCount,
    });
  }

  console.log("🎉 Seed complete!");
  console.log("📊 Summary:");
  console.log(
    `👥 Users: ${await User.countDocuments()} (${await User.countDocuments({
      role: "admin",
    })} admin, ${await User.countDocuments({
      role: "organizer",
    })} organizers, ${await User.countDocuments({
      role: "participant",
    })} participants)`
  );
  console.log(
    `📅 Events: ${await Event.countDocuments()} (${await Event.countDocuments({
      status: "approved",
    })} approved, ${await Event.countDocuments({
      status: "completed",
    })} completed)`
  );
  console.log(`📝 Registrations: ${await Registration.countDocuments()}`);
  console.log(`⭐ Feedback: ${await Feedback.countDocuments()}`);
  console.log(`📸 Media: ${await Media.countDocuments()}`);
  console.log(`✅ Attendance: ${await Attendance.countDocuments()}`);
  console.log(`🏆 Certificates: ${await Certificate.countDocuments()}`);

  console.log("\n🔑 Demo Login Credentials:");
  console.log("Admin Director: mjservices410@gmail.com / password123 (Dr. Rajesh Kumar)");
  console.log("Admin Coordinator: ayancoder8@gmail.com / password123 (Prof. Anita Sharma)");
  console.log("Faculty Organizer: organizer1@eventsphere.com / password123 (Dr. Sarah Johnson)");
  console.log("Student: student1@eventsphere.com / password123 (Alex Thompson)");

  await mongoose.connection.close();
}

run().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
