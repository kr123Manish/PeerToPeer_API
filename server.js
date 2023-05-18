const express = require("express");
const bodyParser = require("body-parser");
const ejs = require("ejs");
const mongoose = require("mongoose");
const cors = require("cors");
const sha256 = require("sha256");
const jwt = require("jsonwebtoken");
const app = express();
const uuid = require("uuid");
const secretKey = "6$3ea7867ygfjh78f32c8faf05a80#";

app.use(cors());
app.set('view engine', 'ejs', 'cors');

app.use(bodyParser.json());

app.use(express.static("public"));
mongoose.connect("mongodb+srv://akash17ju:zxczxc1@peertopeer.za5i18n.mongodb.net/PeerToPeer", {
    useNewUrlParser: "true",
});

mongoose.connection.on("error", err => {
    console.log("err", err)
});

mongoose.connection.on("connected", (err, res) => {
    console.log("Database is connected");
});
const userSchema = new mongoose.Schema({
    userid: { type: String, unique: true, required: true },
    name: { type: String, maxlength: 64 },
    email: { type: String, maxlength: 128 },
    password: { type: String, maxlength: 64 },
    mobileno: { type: String, maxlength: 15 },
    created_at: { type: Date },
});
const userProfileSchema = new mongoose.Schema({
    userid: { type: String, unique: true, required: true },
    gender: { type: String, maxlength: 64 },
    residance_city: { type: String, maxlength: 108 },
    marital_status: { type: Boolean },
    dob: { type: Date },
    occupation: { type: String, maxlength: 100 },
    full_address: { type: String, maxlength: 250 },
    img_url: { type: String, maxlength: 200 },
    updated_at: { type: Date },
});

const bookingsSchema = new mongoose.Schema({
    bookingid: { type: String, unique: true, required: true },
    userid: { type: String, required: true },
    paymentid: { type: String, unique: true, required: true },
    accomodationid: { type: String, required: true },
    numberofguest: { type: Number },
    status: { type: Boolean },
    bookingdate: { type: Date },
});

const cancelledbookingSchema = new mongoose.Schema({
    bookingid: { type: String, unique: true, required: true },
    reason: { type: String },
    dateofcancelled: { type: Date }
});

const accomodationSchema = new mongoose.Schema({
    venderid: { type: String, required: true },
    accomodationid: { type: String, unique: true, required: true },
    availabefor: { type: String, required: true },
    totalseats: { type: Number, required: true },
    occupancies: { type: String, required: true },
    foodavailability: { type: String, required: true },
    cost: { type: Number, required: true },
    ratings: { type: Number, required: true },
    amenities: { type: Array, required: true },
    images: { type: Array, required: true },
    created_at: { type: Date }
});

const paymentSchema = new mongoose.Schema({
    paymentid: { type: String, required: true, unique: true },
    userid: { type: String, required: true },
    accomodationid: { type: String, required: true },
    transactionid: { type: String, required: true, unique: true },
    status: { type: Boolean, required: true },
    payment_date: { type: Date }
});

const myvisitsSchema = new mongoose.Schema({
    userid: { type: String, required: true },
    accomodationid: { type: String, required: true, unique: true },
    visit_date: { type: Date }
})

const userModel = mongoose.model("user", userSchema);
const userProfileModel = mongoose.model("userProfile", userProfileSchema);
const bookingsModel = mongoose.model("bookings", bookingsSchema);
const cancelledbookingsModel = mongoose.model("cancelledbookings", cancelledbookingSchema);
const accomodationModel = mongoose.model("accomodation", accomodationSchema);
const paymentModel = mongoose.model("payment", paymentSchema);
const myvisitsModel = mongoose.model("myvisits", myvisitsSchema);



app.post("/v1/auth/signup", (req, res) => {
    const name = req.body.name;
    const email = req.body.email;
    const password = req.body.password;
    const mobileno = req.body.mobileno;
    if (name.length < 2) {
        res.send("name shoud contain min 2 characters");
    }
    else if (email.length < 1) { res.send("email is required."); }
    else if (password.length < 6) { res.send("password shoud contain min 6 characters"); }
    else {
        const userid = uuid.v4();
        const new_user = new userModel({
            'userid': userid,
            'name': name,
            'email': email,
            'password': sha256(password),
            'mobileno': mobileno,
            'created_at': new Date(),
        });

        const access_token = jwt.sign(userid, secretKey);

        userModel.findOne({ 'mobileno': mobileno }).then(result => {
            if (result) {
                res.send({
                    "status": false,
                    "error":"Mobile Number is already registerd."
                });
            }
            else {
                // console.log(new_user)
                new_user.save().then(result => {
                    const response = {
                        "status": true,
                        "content": {
                            "data": {
                                "userid": result['userid'],
                                "name": result['name'],
                                "email": result['email'],
                                "mobileno": result['mobileno'],
                                "created_at": result['created_at']
                            },
                            "meta": {
                                "access_token": access_token
                            }
                        }
                    }
                    res.send(response);
                }).catch(err => {
                    console.log(err);
                    res.send("Something went wrong.");
                })
            }
        }).catch(error => {
            res.send("Something went wrong.")
        })

    }
});

app.post("/v1/auth/signin", (req, res) => {
    const email = req.body.email;
    const password = req.body.password;

    userModel.findOne({ "email": email, "password": sha256(password) }).then(result => {
        if (result) {
            const response = {
                "status": true,
                "content": {
                    "data": {
                        "userid": result['userid'],
                        "name": result['name'],
                        "email": result['email'],
                        "mobileno": result['mobileno'],
                        "created_at": result['created_at']
                    },
                    "meta": {
                        "access_token": jwt.sign(result['userid'], secretKey)
                    }
                }
            }
            res.send(response);
        } else {
            res.send("User not found.")
        }
    }).catch(err => { res.send("Something wet wrong.") })
});

app.get("/v1/auth/me", (req, res) => {
    const authHeader = req.headers.authorization;
    const bearer_token = authHeader && authHeader.split(' ')[1];
    jwt.verify(bearer_token, secretKey, (err, tokenData) => {
        if (err) {
            res.send("You have not access.");
        } else {
            const userid = tokenData;
            userModel.findOne({ "userid": userid }).then(result => {
                if (result) {
                    const response = {
                        "status": true,
                        "content": {
                            "data": {
                                "userid": result['userid'],
                                "name": result['name'],
                                "email": result['email'],
                                "mobileno": result['mobileno'],
                                "created_at": result['created_at']
                            }
                        }
                    }
                    res.send(response);
                } else {
                    res.send("user not found.");
                }
            }).catch(err => {
                console.log(err);
                res.send("Something went wrong");
            })
        }
    })
});

app.post("/v1/user/addprofile", async (req, res) => {
    try {

        const new_profile = new userProfileModel({
            "userid": req.body.userid,
            "gender": req.body.gender,
            "residance_city": req.body.residance_city,
            "marital_status": req.body.marital_status,
            "dob": req.body.dob,
            "occupation": req.body.occupation,
            "full_address": req.body.full_address,
            "img_url": req.body.img_url,
            "updated_at": new Date()

        });
        const user = await userProfileModel.findOne({ "userid": req.body.userid });
        if (user) {
            res.status(404).send({
                "status": false,
                "error": "user profile already existed"
            })
        } else {
            const result = await new_profile.save();
            res.status(200).send({
                "status": "success",
                "user_profile": result
            });
        }


    } catch (err) {
        console.log(err);
        res.status(500).send(
            {
                "status": false,
                "result": "server side error"
            });
    }

});

app.patch("/v1/user/updateprofile/:userid", async (req, res) => {
    try {
        const userid = req.params.userid;
        const patch = req.body;

        const updateProfile = await userProfileModel.findOneAndUpdate(
            { 'userid': userid },
            { $set: patch },
            { new: true }
        );

        if (!updateProfile) {
            return res.status(404).json({ error: 'user not found' });
        }

        res.status(200).json({
            "status": "success",
            "updatedPofile": updateProfile
        });

    } catch (err) {
        console.log(err);
        res.status(500).send(
            {
                "status": false,
                "result": "server side error"
            });
    }
});

app.post("/v1/booking/newbooking", async (req, res) => {
    const authHeader = req.headers.authorization;
    const bearer_token = authHeader && authHeader.split(' ')[1];
    jwt.verify(bearer_token, secretKey, async (err, tokenData) => {
        if (err) {
            return res.status(401).send("You have not access.");
        } else {
            try {
                const newbooking = new bookingsModel({
                    "userid": tokenData,
                    "bookingid": uuid.v4(),
                    "paymentid": req.body.paymentid,
                    "accomodationid": req.body.accomodationid,
                    "numberofguest": req.body.numberofguest,
                    "status": req.body.status,
                    "bookingdate": new Date(),
                });

                const result = await newbooking.save();
                const decreaseseats = await accomodationModel.updateOne(
                    { "accomodationid": req.body.accomodationid },
                    {
                        $inc: { totalseats: -(req.body.numberofguest) }
                    },);
                return res.status(200).send(newbooking);
            } catch (err) {
                console.log(err);
                return res.status(500).send(
                    {
                        "status": false,
                        "result": "server side error"
                    });
            }
        }
    })
});

app.get("/v1/booking/myallbooking", (req, res) => {
    const authHeader = req.headers.authorization;
    const bearer_token = authHeader && authHeader.split(' ')[1];
    jwt.verify(bearer_token, secretKey, async (err, tokenData) => {
        if (err) {
            return res.status(401).send("You have not access.");
        } else {
            try {
                const result = await bookingsModel.find({
                    "userid": tokenData
                });
                if (result.length > 0) {
                    return res.status(200).send({
                        "status": true,
                        "result": result
                    });
                } else {
                    return res.status(200).send({
                        "status": false,
                        "result": "zero bookings."
                    });
                }
            } catch (err) {
                console.log(err);
                return res.status(500).send(
                    {
                        "status": false,
                        "result": "server side error"
                    });
            }
        }
    });
});

app.post("/v1/booking/cancellbooking", (req, res) => {
    const authHeader = req.headers.authorization;
    const bearer_token = authHeader && authHeader.split(' ')[1];
    jwt.verify(bearer_token, secretKey, async (err, tokenData) => {
        if (err) {
            return res.status(401).send("You have not access.");
        } else {
            try {
                const result = await bookingsModel.updateOne(
                    { "bookingid": req.body.bookingid },
                    {
                        $set: {
                            "status": false
                        }
                    },);
                const cancellbooking = new cancelledbookingsModel({
                    "bookingid": req.body.bookingid,
                    "reason": req.body.reason,
                    "dateofcancelled": new Date()
                });
                const data = await cancellbooking.save();
                return res.status(200).send({
                    "status": "success",
                    "result": data
                });
            } catch (err) {
                console.log(err);
                return res.status(500).send(
                    {
                        "status": false,
                        "result": "server side error"
                    });
            }
        }
    });
});

app.post("/v1/vendor/registeraccomodation", (req, res) => {
    const authHeader = req.headers.authorization;
    const bearer_token = authHeader && authHeader.split(' ')[1];
    jwt.verify(bearer_token, secretKey, async (err, tokenData) => {
        if (err) {
            return res.status(401).send("You have not access.");
        } else {
            try {
                const accomodation = new accomodationModel({
                    "venderid": tokenData,
                    "accomodationid": uuid.v4(),
                    "availabefor": req.body.availabefor,
                    "totalseats": req.body.totalseats,
                    "occupancies": req.body.occupancies,
                    "foodavailability": req.body.foodavailability,
                    "cost": req.body.cost,
                    "ratings": req.body.ratings,
                    "amenities": req.body.amenities,
                    "images": req.body.images,
                    "created_at": new Date()
                });
                const result = await accomodation.save();
                return res.status(200).send({
                    "status": "success",
                    "data": accomodation
                });
            } catch (err) {
                console.log(err);
                return res.status(500).send(
                    {
                        "status": false,
                        "result": "server side error"
                    });
            }
        }
    });
});
app.get("/v1/vendor/myaccomodation", (req, res) => {
    const authHeader = req.headers.authorization;
    const bearer_token = authHeader && authHeader.split(' ')[1];
    jwt.verify(bearer_token, secretKey, async (err, tokenData) => {
        if (err) {
            return res.status(401).send("You have not access.");
        } else {
            try {
                const result = await accomodationModel.find({
                    "venderid": tokenData
                });
                if (result.length > 0) {
                    return res.status(200).send({
                        "status": "success",
                        "data": result
                    });
                } else {
                    return res.status(404).send("accomodations not found");
                }

            } catch (err) {
                console.log(err);
                return res.status(500).send(
                    {
                        "status": false,
                        "result": "server side error"
                    });
            }
        }
    });
});

app.patch("/v1/vendor/updateaccomodation/:accomodationid", (req, res) => {
    const authHeader = req.headers.authorization;
    const bearer_token = authHeader && authHeader.split(' ')[1];
    jwt.verify(bearer_token, secretKey, async (err, tokenData) => {
        if (err) {
            return res.status(401).send("You have not access.");
        } else {
            const accomodationid = req.params.accomodationid;
            const patch = req.body;
            const updateAccoomodation = await accomodationModel.findOneAndUpdate(
                { 'accomodationid': accomodationid },
                { $set: patch },
                { new: true }
            );
            if (!updateAccoomodation) {
                return res.status(404).json({ error: 'accomodation not found' });
            } else {
                return res.status(200).json({
                    "status": "success",
                    "updatedPofile": updateAccoomodation
                });
            }
        }
    });
});

app.post("/v1/payment/dopayment", (req, res) => {
    const authHeader = req.headers.authorization;
    const bearer_token = authHeader && authHeader.split(' ')[1];
    jwt.verify(bearer_token, secretKey, async (err, tokenData) => {
        if (err) {
            return res.status(401).send("You have not access.");
        } else {
            try {
                const new_payment = new paymentModel({
                    "paymentid": uuid.v4(),
                    "userid": tokenData,
                    "accomodationid": req.body.accomodationid,
                    "transactionid": req.body.transactionid,
                    "status": req.body.status,
                    "payment_date": new Date()
                });
                const result = await new_payment.save();
                res.status(200).send({
                    "status": true,
                    "payment_details": result
                });
            } catch (err) {
                console.log(err);
                res.status(500).send(
                    {
                        "status": false,
                        "result": "server side error"
                    });
            }
        }
    });
});

app.get("/v1/payment/allpayments", (req, res) => {
    const authHeader = req.headers.authorization;
    const bearer_token = authHeader && authHeader.split(' ')[1];
    jwt.verify(bearer_token, secretKey, async (err, tokenData) => {
        if (err) {
            return res.status(401).send("You have not access.");
        } else {
            try {
                const result = await paymentModel.find();
                return res.status(200).send(result);
            } catch (err) {
                console.log(err);
                return res.status(500).send(
                    {
                        "status": false,
                        "result": "server side error"
                    });
            }
        }
    });
});

app.get("/v1/user/myvisits", (req, res) => {
    const authHeader = req.headers.authorization;
    const bearer_token = authHeader && authHeader.split(' ')[1];
    jwt.verify(bearer_token, secretKey, async (err, tokenData) => {
        if (err) {
            return res.status(401).send("You have not access.");
        } else {
            try {
                const result = await myvisitsModel.find();
                if(result.length>0){
                    return res.status(200).send(result);
                }else{
                    return res.status(404).send("zero visits")
                }
                
            } catch (err) {
                console.log(err);
                return res.status(500).send(
                    {
                        "status": false,
                        "result": "server side error"
                    });
            }
        }
    });
});

app.post("/v1/user/addmyvisits", (req, res) => {
    const authHeader = req.headers.authorization;
    const bearer_token = authHeader && authHeader.split(' ')[1];
    jwt.verify(bearer_token, secretKey, async (err, tokenData) => {
        if (err) {
            return res.status(401).send("You have not access.");
        } else {
            try {
                const new_visit = new myvisitsModel({
                    "userid": tokenData,
                    "accomodationid": req.body.accomodationid,
                    "visit_date": new Date()
                });
                const result = await new_visit.save();
                res.status(200).send({
                    "status": true,
                    "visit_details": result
                });
            } catch (err) {
                console.log(err);
                res.status(500).send(
                    {
                        "status": false,
                        "result": "server side error"
                    });
            }
        }
    });
});



app.listen(process.env.PORT || 3000, function () {
    console.log("Server started at http://localhost:3000/");
})