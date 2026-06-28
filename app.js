//core nodule
const path = require("path");
// External Module
const express = require("express");
const session = require("express-session");
const dns = require("dns");
dns.setServers(["1.1.1.1", "8.8.8.8"]);
const MongoDBStore = require("connect-mongodb-session")(session);
const DB_PATH =
  "mongodb+srv://nachhiring70:gaurab123456@cluster0.r73dpbb.mongodb.net/Hotel-Booking-System?appName=Cluster0";
const multer = require("multer");
const { default: mongoose } = require("mongoose");

//Local Module
const storeRouter = require("./routes/storeRouter");
const hostRouter = require("./routes/hostRouter");
const authRouter = require("./routes/authRouter");
const errorsController = require("./controllers/errors");
const rootDir = require("./utils/pathUtils");

const app = express();
app.set("view engine", "ejs");
app.set("views", "views");

const store = new MongoDBStore({
  uri: DB_PATH,
  collection: "sessions",
});

const randomString = (length) => {
  const characters =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ12345";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, randomString(10) + "-" + file.originalname);
  },
});

const fileFilter = (req, file, cb) => {
  if (
    file.mimetype === "image/png" ||
    file.mimetype === "image/jpg" ||
    file.mimetype === "image/jpeg"
  ) {
    cb(null, true);
  } else {
    cb(null, false);
  }
};

const multerOptions = {
  storage,
  fileFilter,
};

app.use(express.urlencoded());
app.use(multer(multerOptions).single("photo"));
app.use(express.static(path.join(rootDir, "public")));
app.use("/uploads", express.static(path.join(rootDir, "uploads")));
app.use("/host/uploads", express.static(path.join(rootDir, "uploads")));
app.use("/homes/uploads", express.static(path.join(rootDir, "uploads")));

app.use(
  session({
    secret: "Gaurab nachhiring",
    resave: false,
    saveUninitialized: false,
    store,
  }),
);

// ==================== GLOBAL MIDDLEWARE ====================
app.use((req, res, next) => {
  req.isLoggedIn = req.session.isLoggedIn || false;
  req.user = req.session.user || null;
  res.locals.isLoggedIn = req.isLoggedIn;

  if (req.session.user) {
    res.locals.user = req.session.user;
  } else {
    res.locals.user = null;
  }

  next();
});
// ==================== DEBUG MIDDLEWARE ====================
app.use((req, res, next) => {
  console.log(
    "Session User:",
    req.session.user ? req.session.user.userType : "No user",
  );
  console.log(
    "res.locals.user:",
    res.locals.user ? res.locals.user.userType : "null",
  );
  next();
});

// ==================== HOST PROTECTION ====================
// FIXED: Use res.locals instead of req.isLoggedIn
app.use("/host", (req, res, next) => {
  if (res.locals.isLoggedIn) {
    next();
  } else {
    res.redirect("/login");
  }
});

// ==================== ROUTES ====================
app.use(authRouter);
app.use(storeRouter);
app.use("/host", hostRouter);
app.use(errorsController.pageNotFound);

const PORT = 3008;

mongoose
  .connect(DB_PATH)
  .then(() => {
    console.log("Connected to Mongo");
    app.listen(PORT, () => {
      console.log(`Server running on address http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.log("Error while connecting to Mongo: ", err);
  });
