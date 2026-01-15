#include <Servo.h>

//define servos
Servo servo1;
Servo servo2;

//define p meters
int pot1 = A1;
int pot2 = A2;

//variable to read values from analog pin (p meter)

int valPot1;
int valPot2;


void setup() {

  Serial.begin(9600);
  servo1.attach(3);
  servo2.attach(5);

}

void loop() {


  valPot1 = readPot(pot1);
  valPot1 = map(valPot1, 0, 1023, 0, 180);//scale 
  servo1.write(valPot1);
  delay(10);

  valPot2 = readPot(pot2);
  valPot2 = map(valPot2, 0, 1023, 0, 180);
  servo2.write(valPot2);
  delay(10);

  Serial.print("pot1: ");
  Serial.print(valPot1);
  Serial.print(" | pot2:");
  Serial.println(valPot2);

  delay(10);
}
// stabalising the signal here Irti - 
int readPot(int pin) {
  int reading;

  for(int i = 0; i < 5; i ++) {
    reading = analogRead(pin);
  }

  return reading;
}
