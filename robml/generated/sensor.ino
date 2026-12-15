#include <PinChangeInt.h>
#include <PinChangeIntConfig.h>
#include <EEPROM.h>
#define _NAMIKI_MOTOR	 //for Namiki 22CL-103501PG80:1
#include <fuzzy_table.h>
#include <PID_Beta6.h>
#include <MotorWheel.h>
#include <Omni4WD.h>

void moveForward(double mm) {
	unsigned long ms = (unsigned long)(mm / speedMMPS * 1000.0);
	Omni.setCarAdvance(speedMMPS);
	Omni.delayMS(ms);
	Omni.setCarStop(0);
}
void moveBackward(double mm) {
	unsigned long ms = (unsigned long)(mm / speedMMPS * 1000.0);
	Omni.setCarBackoff(speedMMPS);
	Omni.delayMS(ms);
	Omni.setCarStop(0);
}
void moveLeft(double mm) {
unsigned long ms = (unsigned long)(mm / speedMMPS * 1000.0);
	Omni.setCarLeft(speedMMPS);
	Omni.delayMS(ms);
	Omni.setCarStop(0);
}
void moveRight(double mm) {
unsigned long ms = (unsigned long)(mm / speedMMPS * 1000.0);
	Omni.setCarRight(speedMMPS);
	Omni.delayMS(ms);
	Omni.setCarStop(0);
}
void rotate(double deg, bool left) {
	double r = sqrt(2.0) * Omni.getWheelspan() / 2.0;      // ≈ 212 mm
	unsigned long ms = (unsigned long)((deg * PI / 180.0) * r / speedMMPS * 1000.0);
	left ? Omni.setCarRotateLeft(speedMMPS) : Omni.setCarRotateRight(speedMMPS);
	Omni.delayMS(ms);
	Omni.setCarStop(0);
}
int getTimestamp() {
	//TODO implement this...
}
void getDistance() {
	//TODO implement this...
}


irqISR(irq1, isr1);
MotorWheel wheel1(3, 2, 4, 5, & irq1);

irqISR(irq2, isr2);
MotorWheel wheel2(11, 12, 14, 15, & irq2);

irqISR(irq3, isr3);
MotorWheel wheel3(9, 8, 16, 17, & irq3);

irqISR(irq4, isr4);
MotorWheel wheel4(10, 7, 18, 19, & irq4);

Omni4WD Omni(& wheel1, & wheel2, & wheel3, & wheel4);

void setup() {
    //TCCR0B=TCCR0B&0xf8|0x01;    // warning!! it will change millis()
    TCCR1B = TCCR1B & 0xf8 | 0x01; // Pin9,Pin10 PWM 31250Hz
    TCCR2B = TCCR2B & 0xf8 | 0x01; // Pin3,Pin11 PWM 31250Hz

    Omni.PIDEnable(0.31, 0.01, 0, 10);

    entry(); // Added to run the default main func.
} 

void entry() {
	speedMMPS = 200;
	double time = getTimestamp();
	while(time < 60000) {
		double dist = getDistance() * 10;
		moveForward(dist - 25 * 10); 
		rotate(90, false);
		time = getTimestamp();
	}
}